package com.carbonbridge.report.service;

import com.carbonbridge.report.entity.Report;
import com.carbonbridge.report.entity.ReportAiAnalysis;
import com.carbonbridge.report.entity.ReportAiAnalysis.OllamaFinding;
import com.carbonbridge.report.entity.ReportAiAnalysis.OllamaResult;
import com.carbonbridge.report.repository.ReportAiAnalysisRepository;
import com.carbonbridge.report.repository.ReportRepository;
import com.carbonbridge.report.service.ModerationPolicy.Decision;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

//관리자가 확정한 위반 내용을 검증, 실제 위반 사건처리로 연결
@Service
public class ModerationConfirmationService {

    private final ReportRepository reports;
    private final ReportAiAnalysisRepository analyses;
    private final ModerationCaseService cases;
    private final ModerationViolationService violations;

    public ModerationConfirmationService(
            ReportRepository reports,
            ReportAiAnalysisRepository analyses,
            ModerationCaseService cases,
            ModerationViolationService violations
    ) {
        this.reports = reports;
        this.analyses = analyses;
        this.cases = cases;
        this.violations = violations;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Optional<Decision> recordConfirmedIncident(
            Long reportId,
            Set<ViolationType> confirmedTypes
    ) {
        if (confirmedTypes.isEmpty() || confirmedTypes.stream().anyMatch(type -> type.points() <= 0)) {
            throw new IllegalArgumentException("점수 부과 대상인 확정 위반 유형이 필요합니다.");
        }

        Report report = reports.findByIdForUpdate(reportId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "신고를 찾을 수 없습니다."));

        OllamaResult result = analyses.findById(reportId)
                .filter(analysis -> analysis.getStatus() == ReportAiAnalysis.Status.READY)
                .filter(analysis -> analysis.getOutcome() == ReportAiAnalysis.Outcome.DETECTED)
                .map(ReportAiAnalysis::getOllamaResult)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "근거가 있는 조사 결과가 필요합니다."));

        List<OllamaFinding> confirmedFindings = result.findings().stream()
                .filter(finding -> confirmedTypes.contains(finding.type()))
                .toList();

        Set<ViolationType> supportedTypes = confirmedFindings.stream()
                .map(OllamaFinding::type)
                .collect(Collectors.toSet());
        if (!supportedTypes.equals(confirmedTypes)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "확정하려는 유형의 근거가 조사 결과에 없습니다.");
        }

        Set<Long> evidenceMessageIds = confirmedFindings.stream()
                .flatMap(finding -> finding.evidenceMessageIds().stream())
                .collect(Collectors.toSet());

        Long companyId = report.getReportedCompany().getId();
        String caseKey = cases.resolveCaseKey(
                        report.getRoom().getId(), companyId, evidenceMessageIds)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.CONFLICT, "근거를 하나의 사건에 연결할 수 없습니다."));

        return violations.recordConfirmedViolation(companyId, reportId, caseKey, confirmedTypes);
    }
}