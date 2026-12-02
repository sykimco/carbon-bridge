package com.carbonbridge.support.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record InquiryRequest(
        @NotBlank @Size(max = 30) String category,
        @NotBlank @Size(max = 150) String title,
        @NotBlank String body) {
}