package com.carbonbridge.report.controller;

import com.carbonbridge.moderation.service.AiDecisionCancellationService;
import com.carbonbridge.report.dto.ReportResponse;
import com.carbonbridge.report.dto.ResolveReportRequest;
import com.carbonbridge.report.service.AiStatusService;
import com.carbonbridge.report.service.AiStatusService.AiStatus;
import com.carbonbridge.report.service.ReportService;
import com.carbonbridge.report.dto.ConfirmReportIncidentRequest;
import com.carbonbridge.report.service.ModerationPolicy.Decision;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping("/api/admin/reports")
public class AdminReportController {
    private final ReportService reports;
    private final AiStatusService aiStatus;
    private final AiDecisionCancellationService cancellations;

    public AdminReportController(
            ReportService reports,
            AiStatusService aiStatus,
            AiDecisionCancellationService cancellations) {
        this.reports = reports;
        this.aiStatus = aiStatus;
        this.cancellations = cancellations;
    }

    @GetMapping("/ai-status")
    public AiStatus aiStatus() {
        return aiStatus.current();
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

    @PostMapping("/{id}/cancel-ai-decision")
    public ReportResponse cancelAiDecision(
            Authentication authentication,
            @PathVariable Long id) {
        cancellations.cancel(authentication.getName(), id);
        return reports.detail(id);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ProblemDetail> reportError(ResponseStatusException exception) {
        return ResponseEntity.status(exception.getStatusCode()).body(exception.getBody());
    }
}