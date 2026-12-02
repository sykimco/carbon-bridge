package com.carbonbridge.notification.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record ReadRoomProposalsRequest(
        @NotEmpty List<@NotNull Long> proposalIds) {
}
