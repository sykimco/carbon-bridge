package com.carbonbridge.trade.dto;

import com.carbonbridge.trade.entity.TradeAgreement;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record TradeAgreementResponse(
        Long id,
        Long negotiationId,
        Long listingId,
        String listingTitle,
        String sellerCompanyName,
        String buyerCompanyName,
        String counterpartyCompanyName,
        Short vintageYear,
        Long quantity,
        BigDecimal unitPrice,
        BigDecimal totalAmount,
        LocalDateTime agreedAt) {
    public static TradeAgreementResponse from(
            TradeAgreement agreement,
            Long myCompanyId) {
        String counterparty = agreement.getSellerCompany().getId().equals(myCompanyId)
                ? agreement.getBuyerCompany().getCompanyName()
                : agreement.getSellerCompany().getCompanyName();

        return new TradeAgreementResponse(
                agreement.getId(),
                agreement.getRoom().getId(),
                agreement.getPost().getId(),
                agreement.getPost().getTitle(),
                agreement.getSellerCompany().getCompanyName(),
                agreement.getBuyerCompany().getCompanyName(),
                counterparty,
                agreement.getVintageYear(),
                agreement.getQuantity(),
                agreement.getUnitPrice(),
                agreement.getUnitPrice().multiply(
                        BigDecimal.valueOf(agreement.getQuantity())),
                agreement.getAgreedAt());
    }
}