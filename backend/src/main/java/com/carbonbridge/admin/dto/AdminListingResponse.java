package com.carbonbridge.admin.dto;

import com.carbonbridge.listing.entity.TradePost;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record AdminListingResponse(
        Long id,
        String title,
        String companyName,
        String side,
        Short vintageYear,
        Long quantity,
        BigDecimal unitPrice,
        String description,
        String status,
        String visibility,
        String moderationReason,
        LocalDateTime createdAt) {
    public static AdminListingResponse from(TradePost post) {
        return new AdminListingResponse(
                post.getId(),
                post.getTitle(),
                post.getCompany().getCompanyName(),
                post.getSide().name(),
                post.getVintageYear(),
                post.getQuantity(),
                post.getUnitPrice(),
                post.getDescription(),
                post.getStatus(),
                post.getVisibility(),
                post.getModerationReason(),
                post.getCreatedAt());
    }
}