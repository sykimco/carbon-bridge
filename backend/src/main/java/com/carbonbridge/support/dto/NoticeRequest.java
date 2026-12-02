package com.carbonbridge.support.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record NoticeRequest(
        @NotBlank @Size(max = 120) String title,
        @NotBlank String body,
        boolean important) {
}