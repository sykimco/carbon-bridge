package com.carbonbridge.negotiation.dto;

import jakarta.validation.constraints.Size;

public record RejectNegotiationRequest(
        @Size(max = 500) String reason) {
}