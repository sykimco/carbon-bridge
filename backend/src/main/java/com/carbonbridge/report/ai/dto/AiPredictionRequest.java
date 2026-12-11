package com.carbonbridge.report.ai.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record AiPredictionRequest(
        @JsonProperty("reporter_id") Long reporterId,
        @JsonProperty("reported_id") Long reportedId,
        List<Message> messages) {
    public record Message(
            Long sender,
            String content) {
    }
}