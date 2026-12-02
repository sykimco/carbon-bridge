package com.carbonbridge.negotiation.dto;

import jakarta.validation.constraints.NotNull;

public record ConsentRequest(
        @NotNull Long ownProposalId,
        @NotNull Long otherProposalId) {
}