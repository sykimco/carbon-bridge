package com.carbonbridge.negotiation.dto;

public record SubmitProposalResponse(
        ProposalResponse proposal,
        boolean agreed,
        Long agreementId) {
}