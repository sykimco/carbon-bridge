package com.carbonbridge.report.repository;

import com.carbonbridge.report.entity.ModerationRestriction;
import com.carbonbridge.report.service.ModerationPolicy.Restriction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ModerationRestrictionRepository
        extends JpaRepository<ModerationRestriction, Long> {

    @Query("""
            SELECT DISTINCT restriction.restrictionType
            FROM ModerationRestriction restriction
            JOIN restriction.violationPoint point
            WHERE point.companyId = :companyId
              AND restriction.revokedAt IS NULL
              AND restriction.startsAt <= :now
              AND restriction.endsAt > :now
            """)
    List<Restriction> findActiveTypes(
            @Param("companyId") Long companyId,
            @Param("now") LocalDateTime now
    );
}