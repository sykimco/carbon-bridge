package com.carbonbridge.support.controller;

import com.carbonbridge.support.dto.InquiryRequest;
import com.carbonbridge.support.dto.InquiryResponse;
import com.carbonbridge.support.service.InquiryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/inquiries")
public class InquiryController {
    private final InquiryService inquiries;

    public InquiryController(InquiryService inquiries) {
        this.inquiries = inquiries;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InquiryResponse create(
            Authentication authentication,
            @Valid @RequestBody InquiryRequest request) {
        return inquiries.create(authentication.getName(), request);
    }

    @GetMapping
    public List<InquiryResponse> mine(Authentication authentication) {
        return inquiries.mine(authentication.getName());
    }

    @GetMapping("/{id}")
    public InquiryResponse detail(
            Authentication authentication,
            @PathVariable Long id) {
        return inquiries.myDetail(authentication.getName(), id);
    }
}