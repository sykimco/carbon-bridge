package com.carbonbridge.admin.controller;

import com.carbonbridge.company.entity.VerificationDocument;
import com.carbonbridge.company.service.CompanyVerificationService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

/** 심사할 서류를 브라우저에서 바로 연다. */
@RestController
@RequestMapping("/api/admin/companies/{companyId}/verification/document")
public class AdminVerificationDocumentController {
    private final CompanyVerificationService verifications;

    public AdminVerificationDocumentController(CompanyVerificationService verifications) {
        this.verifications = verifications;
    }

    @GetMapping
    public ResponseEntity<byte[]> open(@PathVariable Long companyId) {
        VerificationDocument document = verifications.document(companyId);
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(document.getFileName(), StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(document.getContent());
    }
}
