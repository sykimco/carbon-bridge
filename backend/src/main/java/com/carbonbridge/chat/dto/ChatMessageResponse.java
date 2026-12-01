package com.carbonbridge.chat.dto;

import java.time.LocalDateTime;

public record ChatMessageResponse(
        Long id,
        Long negotiationId,
        Long senderCompanyId,
        String senderCompanyName,
        String content,
        LocalDateTime createdAt) {
}