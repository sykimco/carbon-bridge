package com.carbonbridge.support.dto;

import com.carbonbridge.support.entity.Inquiry;
import com.carbonbridge.support.entity.InquiryReply;

import java.time.LocalDateTime;
import java.util.List;

public record InquiryResponse(
        Long id,
        String companyName,
        String category,
        String title,
        String body,
        String status,
        LocalDateTime createdAt,
        List<Reply> replies) {
    public record Reply(Long id, String body, LocalDateTime createdAt) {
    }

    public static InquiryResponse from(
            Inquiry inquiry,
            List<InquiryReply> replies) {
        return new InquiryResponse(
                inquiry.getId(),
                inquiry.getCompany().getCompanyName(),
                inquiry.getCategory(),
                inquiry.getTitle(),
                inquiry.getBody(),
                inquiry.getStatus().name(),
                inquiry.getCreatedAt(),
                replies.stream()
                        .map(reply -> new Reply(
                                reply.getId(),
                                reply.getBody(),
                                reply.getCreatedAt()))
                        .toList());
    }
}