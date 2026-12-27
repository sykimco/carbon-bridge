package com.carbonbridge.allowance.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record AllowancePriceItem(
        LocalDate date,
        String productCode,
        BigDecimal closingPrice,
        long volume) {
}