package com.carbonbridge.report.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Set;

public final class ModerationPolicy {

    private static final int RESTRICTION_THRESHOLD = 40;
    private static final int POINT_VALIDITY_DAYS = 90;

    public static LocalDateTime pointsCutoff(LocalDateTime decisionTime) {
        return decisionTime.minusDays(POINT_VALIDITY_DAYS);
    }

    public static boolean meetsCumulativeRestrictionThreshold(long points) {
        return points >= RESTRICTION_THRESHOLD;
    }

    public enum ViolationType {
        // Retained for reading previously stored moderation results.
        REPEATED_MESSAGES(0, false),
        ADVERTISING_SPAM(10, false),
        INSULT(20, false),
        SERIOUS_THREAT(50, true),
        COMPANY_IMPERSONATION(50, true),
        TRADE_FRAUD(100, true);

        private final int points;
        private final boolean severe;

        ViolationType(int points, boolean severe) {
            this.points = points;
            this.severe = severe;
        }

        public int points() {
            return points;
        }
    }

    public enum Restriction {
        NONE,
        NEGOTIATION,
        TRADE_AND_CHAT
    }

    public record Decision(
            int incidentPoints,
            Restriction restriction,
            Duration duration,
            boolean permanentReviewRequired
    ) {}

    public Decision decide(
            int validPointsBeforeIncident,
            Set<ViolationType> confirmedViolations
    ) {
        int incidentPoints = confirmedViolations.stream()
                .mapToInt(type -> type.points)
                .max()
                .orElse(0);

        if (confirmedViolations.contains(ViolationType.TRADE_FRAUD)) {
            return new Decision(
                    incidentPoints, Restriction.TRADE_AND_CHAT, Duration.ofDays(7), true);
        }

        if (confirmedViolations.stream().anyMatch(type -> type.severe)) {
            return new Decision(
                    incidentPoints, Restriction.TRADE_AND_CHAT, Duration.ofDays(7), false);
        }

        if (incidentPoints > 0
                && meetsCumulativeRestrictionThreshold((long) validPointsBeforeIncident + incidentPoints)) {
            return new Decision(
                    incidentPoints, Restriction.NEGOTIATION, Duration.ofHours(24), false);
        }

        return new Decision(incidentPoints, Restriction.NONE, Duration.ZERO, false);
    }
}
