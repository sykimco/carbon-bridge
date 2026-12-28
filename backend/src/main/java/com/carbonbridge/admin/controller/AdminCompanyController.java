package com.carbonbridge.admin.controller;

import com.carbonbridge.admin.dto.AdminCompanyDetailResponse;
import com.carbonbridge.admin.dto.AdminCompanyResponse;
import com.carbonbridge.admin.dto.VerificationDecisionRequest;
import com.carbonbridge.admin.service.AdminCompanyService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/companies")
public class AdminCompanyController {
    private final AdminCompanyService companies;

    public AdminCompanyController(AdminCompanyService companies) {
        this.companies = companies;
    }

    @GetMapping
    public List<AdminCompanyResponse> all() {
        return companies.all();
    }

    @GetMapping("/{id}")
    public AdminCompanyDetailResponse detail(@PathVariable Long id) {
        return companies.detail(id);
    }

    @PatchMapping("/{id}/verification")
    public AdminCompanyDetailResponse decideVerification(
            @PathVariable Long id,
            @Valid @RequestBody VerificationDecisionRequest request) {
        return companies.decideVerification(id, request.decision());
    }
}
