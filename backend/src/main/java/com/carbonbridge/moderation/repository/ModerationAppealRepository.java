package com.carbonbridge.moderation.repository;

import com.carbonbridge.moderation.entity.ModerationAppeal;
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
                   restriction.endsAt AS endsAt
            FROM ModerationAppeal appeal
            JOIN ModerationRestriction restriction ON restriction.id = appeal.restrictionId
            JOIN restriction.violationPoint point
            JOIN Company company ON company.id = point.companyId
            ORDER BY appeal.submittedAt DESC, appeal.id DESC
            """)
    List<ReviewItem> findReviewItems();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT appeal FROM ModerationAppeal appeal WHERE appeal.id = :id")
    Optional<ModerationAppeal> findByIdForUpdate(@Param("id") Long id);
}
