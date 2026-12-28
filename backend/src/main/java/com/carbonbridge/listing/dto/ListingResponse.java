package com.carbonbridge.listing.dto;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.listing.entity.TradePost;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ListingResponse(
        Long id,
        String side,
        String title,
        Short vintageYear,
        Long quantity,
        BigDecimal unitPrice,
        String description,
        String companyName,
        Company.VerificationStatus companyVerificationStatus,
        String status,
        String visibility,
        String moderationReason,
        LocalDateTime createdAt,
        boolean owned) {
    public static ListingResponse from(TradePost post, Long myCompanyId) {
        return new ListingResponse(
                post.getId(),
                post.getSide().name(),
                post.getTitle(),
                post.getVintageYear(),
                post.getQuantity(),
                post.getUnitPrice(),
                post.getDescription(),
                post.getCompany().getCompanyName(),
                post.getCompany().getVerificationStatus(),
                post.getStatus(),
                post.getVisibility(),
                post.getModerationReason(),
                post.getCreatedAt(),
                post.getCompany().getId().equals(myCompanyId));
    }
}