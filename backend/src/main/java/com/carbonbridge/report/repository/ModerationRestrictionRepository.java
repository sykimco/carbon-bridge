package com.carbonbridge.report.repository;

import com.carbonbridge.moderation.dto.CompanyRestrictionResponse;
import com.carbonbridge.report.entity.ModerationRestriction;
import com.carbonbridge.report.service.ModerationPolicy.Restriction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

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

    @Query("""
        SELECT new com.carbonbridge.moderation.dto.CompanyRestrictionResponse(
            restriction.id,
            restriction.restrictionType,
            point.violationType,
            point.points,
            restriction.startsAt,
            restriction.endsAt,
            restriction.revokedAt,
            CASE WHEN restriction.revokedAt IS NULL
                AND restriction.startsAt <= :now
                AND restriction.endsAt > :now
                THEN true ELSE false END,
            appeal.id,
            appeal.status,
            appeal.decision,
            appeal.reviewNote,
            appeal.reviewedAt
        )
        FROM ModerationRestriction restriction
        JOIN restriction.violationPoint point
        LEFT JOIN ModerationAppeal appeal ON appeal.restrictionId = restriction.id
        WHERE point.companyId = :companyId
        ORDER BY restriction.startsAt DESC, restriction.id DESC
        """)
    List<CompanyRestrictionResponse> findCompanyRestrictions(
            @Param("companyId") Long companyId,
            @Param("now") LocalDateTime now
    );

    @Query("""
            SELECT COUNT(restriction)
            FROM ModerationRestriction restriction
            JOIN restriction.violationPoint point
            WHERE restriction.id = :restrictionId
              AND point.companyId = :companyId
            """)
    long countOwnedRestriction(
            @Param("restrictionId") Long restrictionId,
            @Param("companyId") Long companyId
    );

    @Query("""
            SELECT restriction
            FROM ModerationRestriction restriction
            JOIN FETCH restriction.violationPoint point
            WHERE point.companyId = :companyId
              AND restriction.revokedAt IS NULL
              AND restriction.startsAt <= :now
              AND restriction.endsAt > :now
            """)
    List<ModerationRestriction> findActiveRestrictions(
            @Param("companyId") Long companyId,
            @Param("now") LocalDateTime now
    );

    @Query("""
            SELECT point.companyId
            FROM ModerationRestriction restriction
            JOIN restriction.violationPoint point
            WHERE restriction.id = :restrictionId
            """)
    Optional<Long> findOwningCompanyId(@Param("restrictionId") Long restrictionId);
}
