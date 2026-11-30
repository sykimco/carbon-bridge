package com.carbonbridge.listing.dto;

import com.carbonbridge.listing.entity.TradePost.Side;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record CreateListingRequest(
        @NotNull Side side,
        @NotBlank @Size(max = 80) String title,
        @NotNull Short vintageYear,
        @NotNull @Positive Long quantity,
        @NotNull @DecimalMin(value = "0.01") BigDecimal unitPrice,
        @NotBlank String description,
        boolean sellerAttested // 확인체크박스
) {
}