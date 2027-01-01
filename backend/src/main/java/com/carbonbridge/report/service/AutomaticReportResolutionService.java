package com.carbonbridge.report.service;

import com.carbonbridge.report.entity.Report;
import com.carbonbridge.report.entity.ReportAiAnalysis;
import com.carbonbridge.report.repository.ReportAiAnalysisRepository;
import com.carbonbridge.report.repository.ReportRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

import static com.carbonbridge.report.service.ModerationPolicy.Restriction.NONE;
import static com.carbonbridge.report.service.ModerationPolicy.ViolationType.ADVERTISING_SPAM;

@Service
public class AutomaticReportResolutionService {

    private final ReportRepository reports;
    private final ReportAiAnalysisRepository analyses;
    private final ModerationConfirmationService confirmations;
    private final boolean enabled;

    public AutomaticReportResolutionService(
            ReportRepository reports,
            ReportAiAnalysisRepository analyses,
            ModerationConfirmationService confirmations,
            @Value("${moderation.auto-resolution.enabled:false}") boolean enabled
    ) {
        this.reports = reports;
        this.analyses = analyses;
        this.confirmations = confirmations;
        this.enabled = enabled;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void process(Long reportId) {
        if (!enabled) {
            return;
        }

        Report report = reports.findByIdForUpdate(reportId).orElse(null);
        if (report == null || report.getStatus() != Report.Status.PENDING) {
            return;
        }

        ReportAiAnalysis analysis = analyses.findById(reportId).orElse(null);
        if (analysis == null
                || analysis.getStatus() != ReportAiAnalysis.Status.READY
                || analysis.getOllamaResult() == null) {
            return;
        }

        if (analysis.getOutcome() == ReportAiAnalysis.Outcome.NONE) {
            report.resolveAutomatically(
                    Report.Decision.DISMISSED, "조사 결과 위반 정황이 확인되지 않았습니다.");
            return;
        }

        var findings = analysis.getOllamaResult().findings();
        if (analysis.getOutcome() != ReportAiAnalysis.Outcome.DETECTED
                || findings.size() != 1) {
            return;
        }

        var finding = findings.getFirst();
        if (finding.type() != ADVERTISING_SPAM
                || Set.copyOf(finding.evidenceMessageIds()).size() < 2) {
            return;
        }

        var result = confirmations.recordConfirmedIncident(reportId, Set.of(ADVERTISING_SPAM));

        if (result.isEmpty()) {
            report.resolveAutomatically(
                    Report.Decision.WARNING, "이미 점수를 부과한 동일 사건에 연결했습니다.");
            return;
        }

        var decision = result.orElseThrow();
        report.resolveAutomatically(
                decision.restriction() == NONE ? Report.Decision.WARNING : Report.Decision.SUSPENDED,
                "광고성 스팸 위반이 확정되어 " + decision.incidentPoints() + "점을 부과했습니다.");
    }
}
