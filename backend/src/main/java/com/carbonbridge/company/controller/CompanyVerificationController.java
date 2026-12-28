package com.carbonbridge.company.controller;

import com.carbonbridge.company.dto.CompanyProfileResponse;
import com.carbonbridge.company.service.CompanyProfileService;
import com.carbonbridge.company.service.CompanyVerificationService;
import com.carbonbridge.company.service.PdfFile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;

@RestController
@RequestMapping("/api/companies/me/verification")
public class CompanyVerificationController {
    private final CompanyVerificationService verifications;
    private final CompanyProfileService profiles;

    public CompanyVerificationController(
            CompanyVerificationService verifications, CompanyProfileService profiles) {
        this.verifications = verifications;
        this.profiles = profiles;
    }

    @PostMapping
    public CompanyProfileResponse request(
            Authentication authentication,
            @RequestParam("document") MultipartFile document) throws IOException {
        verifications.request(authentication.getName(), toPdf(document));
        return profiles.getMyCompany(authentication.getName());
    }

    private static PdfFile toPdf(MultipartFile document) throws IOException {
        try {
            return new PdfFile(document.getOriginalFilename(), document.getBytes());
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }
}
