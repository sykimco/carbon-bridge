package com.carbonbridge.report.service;

import com.carbonbridge.chat.repository.ChatMessageRepository;
import com.carbonbridge.report.ai.AiReviewClient;
import com.carbonbridge.report.ai.dto.ReportAiAnalysisRequested;
import com.carbonbridge.report.ai.dto.AiPredictionRequest;
import com.carbonbridge.report.ai.dto.AiPredictionResponse;
import com.carbonbridge.report.ai.dto.OllamaEvidence;
import com.carbonbridge.report.entity.Report;
import com.carbonbridge.report.entity.ReportAiAnalysis;
import com.carbonbridge.report.entity.ReportAiAnalysis.Label;
import com.carbonbridge.report.entity.ReportAiAnalysis.Outcome;
import com.carbonbridge.report.repository.ReportAiAnalysisRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;
import com.carbonbridge.report.service.AutomaticReportResolutionService;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;

@Slf4j
@Service
public class ReportAiAnalysisService {

    private final ReportAiAnalysisRepository analyses;
    private final ChatMessageRepository messages;
    private final AiReviewClient client;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate transactions;
    private final boolean enabled;
    private final boolean ollamaEnabled;
    private final AutomaticReportResolutionService automaticResolution;

    public ReportAiAnalysisService(
            ReportAiAnalysisRepository analyses,
            ChatMessageRepository messages,
            AiReviewClient client,
            ApplicationEventPublisher events,
            PlatformTransactionManager transactionManager,
            @Value("${ai.review.enabled}") boolean enabled,
            @Value("${ai.review.ollama-enabled:false}") boolean ollamaEnabled,
            AutomaticReportResolutionService automaticResolution
            ) {
        this.analyses = analyses;
        this.messages = messages;
        this.client = client;
        this.events = events;
        this.transactions = new TransactionTemplate(transactionManager);
        this.enabled = enabled;
        this.ollamaEnabled = enabled && ollamaEnabled;
        this.automaticResolution = automaticResolution;
    }

    public OllamaEvidence evidenceFor(Long roomId, Long targetMessageId, Long reportedId) {
        List<OllamaEvidence.Message> snapshot = messages.findByRoom_IdOrderByIdAsc(roomId).stream()
                .map(message -> new OllamaEvidence.Message(
                        message.getId(), message.getSenderCompany().getId(), message.getContent()))
                .toList();
        return new OllamaEvidence(snapshot, targetMessageId, reportedId);
    }

    public boolean usesOllama() {
        return ollamaEnabled;
    }

    public boolean requiresTarget(OllamaEvidence evidence) {
        try {
            return client.context(evidence).requiresTarget();
        } catch (RuntimeException exception) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "대화 분석 범위를 확인할 수 없습니다.", exception);
        }
    }

    public void requestOllamaAnalysis(Report report, OllamaEvidence evidence) {
        analyses.save(new ReportAiAnalysis(report));
        events.publishEvent(new OllamaAnalysisRequested(report.getId(), evidence));
    }

    public record OllamaAnalysisRequested(Long reportId, OllamaEvidence evidence) {}

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void investigate(OllamaAnalysisRequested event) {
        try {
            OllamaEvidence.Verdict verdict = client.investigate(event.evidence());
            Set<Long> reportedMessageIds = event.evidence().messages().stream()
                    .filter(message -> event.evidence().reportedId().equals(message.sender()))
                    .map(OllamaEvidence.Message::id)
                    .collect(Collectors.toSet());
            List<ReportAiAnalysis.OllamaFinding> findings = verdict.findings().stream()
                    .map(finding -> new ReportAiAnalysis.OllamaFinding(finding.type(), finding.evidenceMessageIds()))
                    .toList();
            boolean valid = findings.stream()
                    .allMatch(finding -> reportedMessageIds.containsAll(finding.evidenceMessageIds()));
            updatePendingAnalysis(event.reportId(), analysis ->
                    analysis.completeOllama(verdict.model(),
                            valid ? verdict.verdict() : "UNCERTAIN",
                            valid ? findings : List.of()));
        } catch (RuntimeException exception) {
            log.warn("Ollama analysis failed for report {} ({})",
                    event.reportId(), exception.getClass().getSimpleName());
            updatePendingAnalysis(event.reportId(), ReportAiAnalysis::markFailed);
            return;
        }

        try {
            automaticResolution.process(event.reportId());
        } catch (RuntimeException exception) {
            log.warn("Automatic resolution failed for report {}", event.reportId(), exception);
        }
    }

    public void requestAnalysis(Report report) {
        if (!enabled) {
            return;
        }

        Long roomId = report.getRoom().getId();
        Long reporterId = report.getReporterCompany().getId();
        Long reportedId = report.getReportedCompany().getId();

        List<AiPredictionRequest.Message> snapshot = messages
                .findTop500ByRoom_IdOrderByIdDesc(roomId)
                .reversed()
                .stream()
                .map(message -> new AiPredictionRequest.Message(
                        message.getSenderCompany().getId(),
                        message.getContent()))
                .toList();

        analyses.save(new ReportAiAnalysis(report));
        events.publishEvent(new ReportAiAnalysisRequested(
                report.getId(),
                new AiPredictionRequest(reporterId, reportedId, snapshot)));
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void analyze(ReportAiAnalysisRequested event) {
        Long reportId = event.reportId();
        AiPredictionRequest request = event.request();

        boolean hasReportedMessage = request.messages().stream()
                .anyMatch(message -> request.reportedId().equals(message.sender()));

        if (!hasReportedMessage) {
            updatePendingAnalysis(reportId, ReportAiAnalysis::markSkipped);
            return;
        }

        try {
            AiPredictionResponse response = client.predict(request);
            updatePendingAnalysis(reportId, analysis -> complete(analysis, response));
        } catch (RuntimeException exception) {
            log.warn("AI analysis failed for report {} ({})",
                    reportId, exception.getClass().getSimpleName());
            updatePendingAnalysis(reportId, ReportAiAnalysis::markFailed);
        }
    }

    private void complete(ReportAiAnalysis analysis, AiPredictionResponse response) {
        switch (response.predictedLabel()) {
            case "NONE" ->
                analysis.complete(Outcome.NONE, response.modelVersion(), Map.of());
            case "OTHER", "UNCERTAIN" ->
                analysis.complete(Outcome.UNCERTAIN, response.modelVersion(), Map.of());
            default -> {
                Label label = Label.valueOf(response.predictedLabel());
                analysis.complete(
                        Outcome.DETECTED,
                        response.modelVersion(),
                        Map.of(label, response.predictionScore()));
            }
        }
    }

    private void updatePendingAnalysis(Long reportId, Consumer<ReportAiAnalysis> update) {
        transactions.executeWithoutResult(transaction -> analyses.findById(reportId)
                .filter(analysis -> analysis.getStatus() == ReportAiAnalysis.Status.PENDING)
                .ifPresent(update));
    }
}
