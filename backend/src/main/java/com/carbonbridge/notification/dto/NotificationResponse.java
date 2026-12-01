package com.carbonbridge.notification.dto;

import com.carbonbridge.notification.entity.Notification;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        Notification.Type type,
        Long roomId,
        Long chatMessageId,
        String companyName,
        String text,
        LocalDateTime createdAt) {
    public static NotificationResponse from(Notification notification) {
        boolean request = notification.getType() == Notification.Type.NEGOTIATION_REQUEST;

        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getRoom().getId(),
                request ? null : notification.getChatMessage().getId(),
                request
                        ? notification.getRoom()
                                .getRequesterCompany().getCompanyName()
                        : notification.getChatMessage()
                                .getSenderCompany().getCompanyName(),
                request
                        ? "거래 협의를 요청했습니다."
                        : "새 메시지를 보냈습니다.",
                notification.getCreatedAt());
    }
}