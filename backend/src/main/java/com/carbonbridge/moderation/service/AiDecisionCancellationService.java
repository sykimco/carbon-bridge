package com.carbonbridge.moderation.service;

import com.carbonbridge.report.repository.ReportRepository;
import com.carbonbridge.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** AI가 처리한 신고의 판정, 점수, 이용 제한을 함께 취소하고 관리자 검토로 넘긴다. */
@Service
public class AiDecisionCancellationService {

    private final ReportRepository reports;
    private final UserRepository users;
    private final ModerationRestrictionCorrectionService corrections;

    public AiDecisionCancellationService(
            ReportRepository reports,
            UserRepository users,
            ModerationRestrictionCorrectionService corrections
    ) {
        this.reports = reports;
        this.users = users;
        this.corrections = corrections;
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public void cancel(String loginId, Long reportId) {
        var admin = users.findByLoginId(loginId)
                .filter(user -> "ADMIN".equals(user.getRole()))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "관리자만 판정을 취소할 수 있습니다."));

        var report = reports.findByIdForUpdate(reportId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "신고를 찾을 수 없습니다."));

        if (!report.isResolvedByAi()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "AI가 처리한 신고가 아니거나 이미 취소한 판정입니다.");
        }

        corrections.overturnReport(reportId, report.getReportedCompany().getId());
        report.cancelAiDecision(admin);
    }
}
