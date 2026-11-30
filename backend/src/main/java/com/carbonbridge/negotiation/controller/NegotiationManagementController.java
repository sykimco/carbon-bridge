package com.carbonbridge.negotiation.controller;

import com.carbonbridge.negotiation.dto.NegotiationSummaryResponse;
import com.carbonbridge.negotiation.dto.RejectNegotiationRequest;
import com.carbonbridge.negotiation.service.NegotiationManagementService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/negotiations")
public class NegotiationManagementController {
    private final NegotiationManagementService negotiations;

    public NegotiationManagementController(
            NegotiationManagementService negotiations) {
        this.negotiations = negotiations;
    }

    @GetMapping
    public List<NegotiationSummaryResponse> mine(Authentication authentication) {
        return negotiations.mine(authentication.getName());
    }

    @PostMapping("/{id}/accept")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void accept(
            Authentication authentication,
            @PathVariable Long id) {
        negotiations.accept(authentication.getName(), id);
    }

    @PostMapping("/{id}/reject")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reject(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody RejectNegotiationRequest request) {
        negotiations.reject(authentication.getName(), id, request.reason());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(
            Authentication authentication,
            @PathVariable Long id) {
        negotiations.cancel(authentication.getName(), id);
    }
}