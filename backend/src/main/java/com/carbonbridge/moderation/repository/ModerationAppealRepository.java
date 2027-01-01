package com.carbonbridge.moderation.repository;

import com.carbonbridge.moderation.entity.ModerationAppeal;
import com.carbonbridge.report.service.ModerationPolicy.Restriction;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ModerationAppealRepository extends JpaRepository<ModerationAppeal, Long> {
    boolean existsByRestrictionId(Long restrictionId);

    @Query("""
            SELECT COUNT(appeal)
            FROM ModerationAppeal appeal
            JOIN ModerationRestriction restriction ON restriction.id = appeal.restrictionId
            JOIN restriction.violationPoint point
            WHERE point.reportId = :reportId
            """)
    long countByReportId(@Param("reportId") Long reportId);

    interface ReviewItem {
        Long getId();
        Long getRestrictionId();
        String getCompanyName();
        String getReason();
        ModerationAppeal.Status getStatus();
        ModerationAppeal.Decision getDecision();
        String getReviewNote();
        LocalDateTime getSubmittedAt();
        LocalDateTime getReviewedAt();
        ViolationType getViolationType();
        int getPoints();
        LocalDateTime getEndsAt();
        Restriction getRestrictionType();
        /** 점수를 부과한 신고. 예전 점수에는 없다. */
        Long getReportId();
        /** 처음 판정을 AI 조사 결과로 자동 처리했는지 */
        boolean getJudgedByAi();
    }

    @Query("""
            SELECT appeal.id AS id,
                   appeal.restrictionId AS restrictionId,
                   company.companyName AS companyName,
                   appeal.reason AS reason,
                   appeal.status AS status,
                   appeal.decision AS decision,
                   appeal.reviewNote AS reviewNote,
                   appeal.submittedAt AS submittedAt,
                   appeal.reviewedAt AS reviewedAt,
                   point.violationType AS violationType,
                   point.points AS points,
                   restriction.endsAt AS endsAt,
                   restriction.restrictionType AS restrictionType,
                   point.reportId AS reportId,
                   CASE WHEN report.reviewer IS NULL OR report.aiDecisionCanceledAt IS NOT NULL
                        THEN true ELSE false END AS judgedByAi
            FROM ModerationAppeal appeal
            JOIN ModerationRestriction restriction ON restriction.id = appeal.restrictionId
            JOIN restriction.violationPoint point
            JOIN Company company ON company.id = point.companyId
            LEFT JOIN Report report ON report.id = point.reportId
            ORDER BY appeal.submittedAt DESC, appeal.id DESC
            """)
    List<ReviewItem> findReviewItems();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT appeal FROM ModerationAppeal appeal WHERE appeal.id = :id")
    Optional<ModerationAppeal> findByIdForUpdate(@Param("id") Long id);
}
