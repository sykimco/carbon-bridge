package com.carbonbridge.report.dto;

import com.carbonbridge.report.entity.Report;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ResolveReportRequest(
        @NotNull Report.Decision decision,
        @NotBlank @Size(max = 2000) String memo) {
}