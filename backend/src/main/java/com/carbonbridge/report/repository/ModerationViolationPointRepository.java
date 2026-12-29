package com.carbonbridge.report.repository;

import com.carbonbridge.report.entity.ModerationViolationPoint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface ModerationViolationPointRepository
        extends JpaRepository<ModerationViolationPoint, Long> {

    @Query("""
            SELECT COALESCE(SUM(point.points), 0)
            FROM ModerationViolationPoint point
            WHERE point.companyId = :companyId
              AND point.voidedAt IS NULL
              AND point.confirmedAt > :cutoff
              AND point.confirmedAt <= :now
            """)
    long sumValidPoints(
            @Param("companyId") Long companyId,
            @Param("cutoff") LocalDateTime cutoff,
            @Param("now") LocalDateTime now
    );

    @Query("""
            SELECT COALESCE(SUM(point.points), 0)
            FROM ModerationViolationPoint point
            WHERE point.companyId = :companyId
              AND point.voidedAt IS NULL
              AND point.confirmedAt > :cutoff
              AND (
                    point.confirmedAt < :decisionTime
                    OR (point.confirmedAt = :decisionTime AND point.id <= :triggerPointId)
              )
            """)
    long sumValidPointsAtRestriction(
            @Param("companyId") Long companyId,
            @Param("cutoff") LocalDateTime cutoff,
            @Param("decisionTime") LocalDateTime decisionTime,
            @Param("triggerPointId") Long triggerPointId
    );

    boolean existsByCompanyIdAndCaseKey(Long companyId, String caseKey);
}
