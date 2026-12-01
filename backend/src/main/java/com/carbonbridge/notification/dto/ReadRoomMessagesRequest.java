package com.carbonbridge.notification.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record ReadRoomMessagesRequest(
        @NotEmpty List<@NotNull Long> messageIds) {
}