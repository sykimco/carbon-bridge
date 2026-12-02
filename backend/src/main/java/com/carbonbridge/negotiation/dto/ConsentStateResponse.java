package com.carbonbridge.negotiation.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ConsentStateResponse(
        boolean termsMatch,
        boolean myConsent,
        boolean theirConsent,
        boolean agreed,
        Long agreementId,
        Long agreedQuantity,
        BigDecimal agreedUnitPrice,
        LocalDateTime agreedAt) {
}
