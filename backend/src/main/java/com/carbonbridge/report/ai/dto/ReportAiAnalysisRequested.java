package com.carbonbridge.report.ai.dto;

import com.carbonbridge.report.ai.dto.AiPredictionRequest;

public record ReportAiAnalysisRequested(
        Long reportId,
        AiPredictionRequest request) {
}