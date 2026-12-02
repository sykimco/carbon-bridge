package com.carbonbridge.report.controller;

import com.carbonbridge.report.dto.CreateReportRequest;
import com.carbonbridge.report.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/negotiations/{roomId}/reports")
public class ReportController {
    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Long create(
            Authentication authentication,
            @PathVariable Long roomId,
            @Valid @RequestBody CreateReportRequest request) {
        return reports.create(authentication.getName(), roomId, request);
    }
}