package com.carbonbridge.moderation.dto;

import com.carbonbridge.moderation.entity.ModerationAppeal.Decision;
import com.carbonbridge.moderation.entity.ModerationAppeal.Status;
import com.carbonbridge.report.service.ModerationPolicy.Restriction;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;

public record CompanyRestrictionResponse(
        Long id,
        Restriction restrictionType,
        ViolationType violationType,
        int points,
        Instant startsAt,
        Instant endsAt,
        Instant revokedAt,
        boolean active,
        Appeal appeal
) {
    public record Appeal(
            Long id,
            Status status,
            Decision decision,
            String reviewNote,
            Instant reviewedAt
    ) {}

    public CompanyRestrictionResponse(
            Long id,
            Restriction restrictionType,
            ViolationType violationType,
            int points,
            LocalDateTime startsAt,
            LocalDateTime endsAt,
            LocalDateTime revokedAt,
            boolean active,
            Long appealId,
            Status appealStatus,
            Decision appealDecision,
            String appealReviewNote,
            LocalDateTime appealReviewedAt
    ) {
        this(
                id,
                restrictionType,
                violationType,
                points,
                toInstant(startsAt),
                toInstant(endsAt),
                toInstant(revokedAt),
                active,
                appealId == null ? null : new Appeal(
                        appealId, appealStatus, appealDecision, appealReviewNote, toInstant(appealReviewedAt))
        );
    }

    private static Instant toInstant(LocalDateTime time) {
        return time == null ? null : time.toInstant(ZoneOffset.UTC);
    }
}
