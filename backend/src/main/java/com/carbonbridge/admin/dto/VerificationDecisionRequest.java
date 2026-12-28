package com.carbonbridge.admin.dto;

import jakarta.validation.constraints.NotNull;

public record VerificationDecisionRequest(@NotNull Decision decision) {
    public enum Decision {
        APPROVED, REJECTED
    }
}
