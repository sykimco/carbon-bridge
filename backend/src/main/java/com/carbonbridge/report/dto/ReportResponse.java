package com.carbonbridge.report.dto;

import com.carbonbridge.chat.entity.ChatMessage;
import com.carbonbridge.report.entity.Report;

import java.time.LocalDateTime;
import java.util.List;

public record ReportResponse(
        Long id,
        String reporterCompanyName,
        String targetCompanyName,
        Report.Reason reason,
        String description,
        Long roomId,
        LocalDateTime createdAt,
        Report.Status status,
        Report.Decision decision,
        LocalDateTime reviewStartedAt,
        String resolutionMemo,
        LocalDateTime resolvedAt,
        boolean resolvedByAi,
        LocalDateTime aiDecisionCanceledAt,
        List<ReportPenalty> penalties,
        List<Message> messages,
        ReportAiAnalysisResponse aiAnalysis) {
    public record Message(
            Long id,
            String senderCompanyName,
            String content,
            LocalDateTime createdAt) {
        public static Message from(ChatMessage message) {
            return new Message(
                    message.getId(),
                    message.getSenderCompany().getCompanyName(),
                    message.getContent(),
                    message.getCreatedAt());
        }
    }

    public static ReportResponse from(
            Report report,
            List<ReportPenalty> penalties,
            List<ChatMessage> messages,
            ReportAiAnalysisResponse aiAnalysis) {
        return new ReportResponse(
                report.getId(),
                report.getReporterCompany().getCompanyName(),
                report.getReportedCompany().getCompanyName(),
                report.getReason(),
                report.getDescription(),
                report.getRoom().getId(),
                report.getCreatedAt(),
                report.getStatus(),
                report.getDecision(),
                report.getReviewStartedAt(),
                report.getResolutionNote(),
                report.getResolvedAt(),
                report.isResolvedByAi(),
                report.getAiDecisionCanceledAt(),
                penalties,
                messages.stream().map(Message::from).toList(),
                aiAnalysis);
    }
}