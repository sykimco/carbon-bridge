package com.carbonbridge.negotiation.controller;

import com.carbonbridge.negotiation.dto.CreateProposalRequest;
import com.carbonbridge.negotiation.dto.ProposalResponse;
import com.carbonbridge.negotiation.dto.SubmitProposalResponse;
import com.carbonbridge.negotiation.service.ProposalService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/negotiations/{roomId}/proposals")
public class ProposalController {
    private final ProposalService proposals;

    public ProposalController(ProposalService proposals) {
        this.proposals = proposals;
    }

    @GetMapping
    public List<ProposalResponse> history(
            Authentication authentication,
            @PathVariable Long roomId) {
        return proposals.history(authentication.getName(), roomId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SubmitProposalResponse submit(
            Authentication authentication,
            @PathVariable Long roomId,
            @Valid @RequestBody CreateProposalRequest request) {
        return proposals.submit(
                authentication.getName(),
                roomId,
                request);
    }
}