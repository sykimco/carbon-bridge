package com.carbonbridge.admin.dto;

import com.carbonbridge.company.entity.Company;

import java.time.LocalDateTime;

public record AdminCompanyResponse(
        Long id,
        String companyName,
        String businessNumber,
        LocalDateTime createdAt,
        Company.AccountStatus accountStatus,
        Company.VerificationStatus verificationStatus,
        LocalDateTime verificationRequestedAt,
        long listingCount,
        long activeNegotiationCount,
        long receivedReportCount) {

    public static AdminCompanyResponse from(
            Company company,
            long listingCount,
            long activeNegotiationCount,
            long receivedReportCount) {
        return new AdminCompanyResponse(
                company.getId(),
                company.getCompanyName(),
                company.getBusinessNumber(),
                company.getCreatedAt(),
                company.getAccountStatus(),
                company.getVerificationStatus(),
                company.getVerificationRequestedAt(),
                listingCount,
                activeNegotiationCount,
                receivedReportCount);
    }
}
