package com.carbonbridge.negotiation.controller;

import com.carbonbridge.negotiation.dto.NegotiationRequestResponse;
import com.carbonbridge.negotiation.service.NegotiationRequestService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/listings/{listingId}/negotiations")
public class NegotiationRequestController {
    private final NegotiationRequestService requests;

    public NegotiationRequestController(NegotiationRequestService requests) {
        this.requests = requests;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public NegotiationRequestResponse request(
            Authentication authentication,
            @PathVariable Long listingId) {
        return requests.request(authentication.getName(), listingId);
    }

    @GetMapping("/mine")
    public ResponseEntity<NegotiationRequestResponse> myRequest(
            Authentication authentication,
            @PathVariable Long listingId) {
        return requests.myRequest(authentication.getName(), listingId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }
}