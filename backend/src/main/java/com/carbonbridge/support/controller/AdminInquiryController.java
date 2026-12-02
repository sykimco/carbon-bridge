package com.carbonbridge.support.controller;

import com.carbonbridge.support.dto.InquiryResponse;
import com.carbonbridge.support.dto.ReplyRequest;
import com.carbonbridge.support.service.InquiryService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/inquiries")
public class AdminInquiryController {
    private final InquiryService inquiries;

    public AdminInquiryController(InquiryService inquiries) {
        this.inquiries = inquiries;
    }

    @GetMapping
    public List<InquiryResponse> all() {
        return inquiries.allForAdmin();
    }

    @PostMapping("/{id}/replies")
    public InquiryResponse reply(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody ReplyRequest request) {
        return inquiries.reply(authentication.getName(), id, request.body());
    }
}