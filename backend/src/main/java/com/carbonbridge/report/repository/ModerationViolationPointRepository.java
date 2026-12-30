package com.carbonbridge.report.repository;

import com.carbonbridge.report.dto.ReportPenalty;
import com.carbonbridge.report.entity.ModerationViolationPoint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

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

    List<ModerationViolationPoint> findByReportId(Long reportId);

    @Query("""
            SELECT new com.carbonbridge.report.dto.ReportPenalty(
                point.reportId, point.violationType, point.points,
                restriction.restrictionType, point.voidedAt, restriction.revokedAt)
            FROM ModerationViolationPoint point
            LEFT JOIN ModerationRestriction restriction ON restriction.violationPoint = point
            WHERE point.reportId IS NOT NULL
            ORDER BY point.id
            """)
    List<ReportPenalty> findAllReportPenalties();

    @Query("""
            SELECT new com.carbonbridge.report.dto.ReportPenalty(
                point.reportId, point.violationType, point.points,
                restriction.restrictionType, point.voidedAt, restriction.revokedAt)
            FROM ModerationViolationPoint point
            LEFT JOIN ModerationRestriction restriction ON restriction.violationPoint = point
            WHERE point.reportId = :reportId
            ORDER BY point.id
            """)
    List<ReportPenalty> findReportPenalties(@Param("reportId") Long reportId);
}
