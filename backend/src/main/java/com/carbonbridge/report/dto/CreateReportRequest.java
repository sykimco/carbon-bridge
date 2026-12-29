package com.carbonbridge.report.dto;

import com.carbonbridge.report.entity.Report;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CreateReportRequest(
        @NotNull Report.Reason reason,
        @NotBlank @Size(max = 2000) String description,
        @Positive Long targetMessageId
        ) {
}
