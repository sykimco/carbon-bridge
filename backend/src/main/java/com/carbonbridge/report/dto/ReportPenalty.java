package com.carbonbridge.report.dto;

import com.carbonbridge.report.service.ModerationPolicy.Restriction;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;

import java.time.LocalDateTime;

/** 신고를 처리하며 부과한 점수와 이용 제한. 제한이 없으면 restrictionType이 비어 있다. */
public record ReportPenalty(
        Long reportId,
        ViolationType violationType,
        int points,
        Restriction restrictionType,
        LocalDateTime voidedAt,
        LocalDateTime revokedAt) {
}
