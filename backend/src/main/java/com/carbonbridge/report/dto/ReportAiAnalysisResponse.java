package com.carbonbridge.report.dto;

import com.carbonbridge.report.entity.ReportAiAnalysis;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

public record ReportAiAnalysisResponse(
        ReportAiAnalysis.Status status,
        ReportAiAnalysis.Outcome outcome,
        Map<ReportAiAnalysis.Label, BigDecimal> labelScores,
        ReportAiAnalysis.OllamaResult ollamaResult,
        String modelVersion,
        LocalDateTime analyzedAt) {
    public static ReportAiAnalysisResponse from(ReportAiAnalysis analysis) {
        return new ReportAiAnalysisResponse(
                analysis.getStatus(),
                analysis.getOutcome(),
                analysis.getLabelScores(),
                analysis.getOllamaResult(),
                analysis.getModelVersion(),
                analysis.getAnalyzedAt());
    }
}
