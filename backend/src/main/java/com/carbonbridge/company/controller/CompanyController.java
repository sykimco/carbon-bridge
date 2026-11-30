package com.carbonbridge.company.controller;

import com.carbonbridge.company.dto.CompanyProfileResponse;
import com.carbonbridge.company.service.CompanyProfileService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {
    private final CompanyProfileService profiles;

    public CompanyController(CompanyProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping("/me")
    public CompanyProfileResponse me(Authentication authentication) {
        return profiles.getMyCompany(authentication.getName());
    }
}