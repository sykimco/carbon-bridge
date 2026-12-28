package com.carbonbridge.company.dto;

import com.carbonbridge.company.entity.Company;

import java.time.LocalDateTime;

public record CompanyProfileResponse(
        String companyName,
        String businessRegistrationNumber,
        String representativeName,
        String address,
        Company.VerificationStatus verificationStatus,
        LocalDateTime verificationRequestedAt,
        LocalDateTime verifiedAt,
        String managerName,
        String managerPhone,
        String loginEmail) {
}