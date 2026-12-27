package com.carbonbridge.allowance.dto;

import java.time.LocalDate;
import java.util.List;

public record AllowancePriceResponse(
        String source,
        LocalDate asOf,
        List<AllowancePriceItem> prices) {
}