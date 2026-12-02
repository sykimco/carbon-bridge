package com.carbonbridge.negotiation.dto;

public record ConsentStateResponse(
        boolean termsMatch,
        boolean myConsent,
        boolean theirConsent,
        boolean agreed,
        Long agreementId) {
}