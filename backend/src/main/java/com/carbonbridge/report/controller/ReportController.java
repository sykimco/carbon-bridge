package com.carbonbridge.report.controller;

import com.carbonbridge.report.dto.CreateReportRequest;
import com.carbonbridge.report.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/negotiations/{roomId}/reports")
public class ReportController {
    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    @GetMapping("/context-requirement")
    public ReportService.ContextRequirement contextRequirement(
            Authentication authentication, @PathVariable Long roomId) {
        return reports.contextRequirement(authentication.getName(), roomId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Long create(
            Authentication authentication,
            @PathVariable Long roomId,
            @Valid @RequestBody CreateReportRequest request) {
        return reports.create(authentication.getName(), roomId, request);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ProblemDetail> reportError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode()).body(exception.getBody());
    }
}
