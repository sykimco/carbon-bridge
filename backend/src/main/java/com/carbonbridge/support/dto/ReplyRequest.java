package com.carbonbridge.support.dto;

import jakarta.validation.constraints.NotBlank;

public record ReplyRequest(@NotBlank String body) {
}