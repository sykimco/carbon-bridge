package com.carbonbridge.report.ai.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.carbonbridge.report.service.ModerationPolicy.ViolationType;

import java.util.List;

public record OllamaEvidence(
        List<Message> messages,
        @JsonProperty("target_message_id") Long targetMessageId,
        @JsonProperty("reported_id") Long reportedId
) {
    public record Message(Long id, Long sender, String content) {}

    public record Context(@JsonProperty("requires_target") boolean requiresTarget) {}

    public record Verdict(
            String model,
            String verdict,
            List<Finding> findings
    ) {}

    public record Finding(
            ViolationType type,
            @JsonProperty("evidence_message_ids") List<Long> evidenceMessageIds
    ) {}
}
