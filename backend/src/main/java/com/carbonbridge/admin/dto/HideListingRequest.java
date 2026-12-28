package com.carbonbridge.admin.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record HideListingRequest(@NotBlank @Size(max = 500) String reason) {
}
