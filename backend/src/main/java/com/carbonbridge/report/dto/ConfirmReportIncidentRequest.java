package com.carbonbridge.report.dto;

import com.carbonbridge.report.service.ModerationPolicy.ViolationType;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record ConfirmReportIncidentRequest(
        @NotEmpty @Size(max = 5) Set<@NotNull ViolationType> confirmedTypes
) {
}