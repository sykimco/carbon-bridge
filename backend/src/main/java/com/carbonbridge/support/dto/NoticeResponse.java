package com.carbonbridge.support.dto;

import com.carbonbridge.support.entity.Notice;

import java.time.LocalDateTime;

public record NoticeResponse(
        Long id,
        String title,
        String body,
        boolean important,
        LocalDateTime createdAt,
        LocalDateTime updatedAt) {
    public static NoticeResponse from(Notice notice) {
        return new NoticeResponse(
                notice.getId(),
                notice.getTitle(),
                notice.getBody(),
                notice.isImportant(),
                notice.getCreatedAt(),
                notice.getUpdatedAt());
    }
}