package com.carbonbridge.report.controller;

import com.carbonbridge.report.dto.ReportResponse;
import com.carbonbridge.report.dto.ResolveReportRequest;
import com.carbonbridge.report.service.ReportService;
import com.carbonbridge.report.dto.ConfirmReportIncidentRequest;
import com.carbonbridge.report.service.ModerationPolicy.Decision;
import org.springframework.http.ResponseEntity;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportController {
    private final ReportService reports;

    public AdminReportController(ReportService reports) {
        this.reports = reports;
    }

    @GetMapping
    public List<ReportResponse> list() {
        return reports.list();
    }

    @GetMapping("/{id}")
    public ReportResponse detail(@PathVariable Long id) {
        return reports.detail(id);
    }

    @PostMapping("/{id}/review")
    public ReportResponse startReview(
            Authentication authentication,
            @PathVariable Long id) {
        return reports.startReview(authentication.getName(), id);
    }

    @PostMapping("/{id}/resolution")
    public ReportResponse resolve(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody ResolveReportRequest request) {
        return reports.resolve(authentication.getName(), id, request);
    }

    @PostMapping("/{id}/confirm-incident")
    public ResponseEntity<Decision> confirmIncident(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody ConfirmReportIncidentRequest request
    ) {
        return reports.confirmIncident(
                        authentication.getName(), id, request.confirmedTypes())
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
}