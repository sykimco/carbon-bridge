package com.carbonbridge.notification.dto;

import com.carbonbridge.notification.entity.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Notification.Type type,
        Long roomId,
        Long chatMessageId,
        Long proposalId,
        String companyName,
        String text,
        LocalDateTime createdAt) {
    public static NotificationResponse from(Notification notification) {
        boolean request = notification.getType() == Notification.Type.NEGOTIATION_REQUEST;
        boolean chat = notification.getType() == Notification.Type.CHAT_MESSAGE;

        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getRoom().getId(),
                chat ? notification.getChatMessage().getId() : null,
                notification.getProposal() == null ? null : notification.getProposal().getId(),
                request
                        ? notification.getRoom()
                                .getRequesterCompany().getCompanyName()
                        : chat
                                ? notification.getChatMessage().getSenderCompany().getCompanyName()
                                : notification.getProposal().getProposerCompany().getCompanyName(),
                request
                        ? "거래 협의를 요청했습니다."
                        : chat
                                ? "새 메시지를 보냈습니다."
                                : "새 거래 조건을 제안했습니다.",
                notification.getCreatedAt());
    }
}
