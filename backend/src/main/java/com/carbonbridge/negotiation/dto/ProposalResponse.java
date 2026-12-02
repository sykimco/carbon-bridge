package com.carbonbridge.negotiation.dto;

import com.carbonbridge.negotiation.entity.NegotiationProposal;
import com.fasterxml.jackson.annotation.JsonFormat;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ProposalResponse(
        Long id,
        Long roomId,
        Long proposerCompanyId,
        String proposerCompanyName,
        Long quantity,
        @JsonFormat(shape = JsonFormat.Shape.STRING) BigDecimal unitPrice,
        LocalDateTime createdAt) {
    public static ProposalResponse from(NegotiationProposal proposal) {
        return new ProposalResponse(
                proposal.getId(),
                proposal.getRoom().getId(),
                proposal.getProposerCompany().getId(),
                proposal.getProposerCompany().getCompanyName(),
                proposal.getQuantity(),
                proposal.getUnitPrice(),
                proposal.getCreatedAt());
    }
}