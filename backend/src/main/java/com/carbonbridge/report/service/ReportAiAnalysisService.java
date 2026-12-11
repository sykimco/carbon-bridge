package com.carbonbridge.report.service;

import com.carbonbridge.chat.repository.ChatMessageRepository;
import com.carbonbridge.report.ai.AiReviewClient;
import com.carbonbridge.report.ai.dto.ReportAiAnalysisRequested;
import com.carbonbridge.report.ai.dto.AiPredictionRequest;
import com.carbonbridge.report.ai.dto.AiPredictionResponse;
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
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

@Slf4j
@Service
public class ReportAiAnalysisService {

    private final ReportAiAnalysisRepository analyses;
    private final ChatMessageRepository messages;
    private final AiReviewClient client;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate transactions;
    private final boolean enabled;

    public ReportAiAnalysisService(
            ReportAiAnalysisRepository analyses,
            ChatMessageRepository messages,
            AiReviewClient client,
            ApplicationEventPublisher events,
            PlatformTransactionManager transactionManager,
            @Value("${ai.review.enabled}") boolean enabled) {
        this.analyses = analyses;
        this.messages = messages;
        this.client = client;
        this.events = events;
        this.transactions = new TransactionTemplate(transactionManager);
        this.enabled = enabled;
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