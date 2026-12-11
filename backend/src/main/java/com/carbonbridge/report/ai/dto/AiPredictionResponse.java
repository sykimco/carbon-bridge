package com.carbonbridge.report.ai.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import java.util.Map;

public record AiPredictionResponse(
        @JsonProperty("predicted_label") String predictedLabel,
        @JsonProperty("prediction_score") BigDecimal predictionScore,
        @JsonProperty("class_probabilities") Map<String, BigDecimal> classProbabilities,
        @JsonProperty("model_version") String modelVersion,
        @JsonProperty("review_required") boolean reviewRequired) {
}