package com.carbonbridge.admin.dto;

import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.entity.CompanyManager;

import java.time.LocalDateTime;

/** 담당자와 이메일은 추가 조회가 필요해 목록에는 넣지 않고 상세에서만 내려준다. */
public record AdminCompanyDetailResponse(
        Long id,
        String companyName,
        String businessNumber,
        LocalDateTime createdAt,
        Company.AccountStatus accountStatus,
        String verificationStatus,
        String managerName,
        String managerPhone,
        String loginEmail,
        long listingCount,
        long activeNegotiationCount,
        long receivedReportCount) {

    public static AdminCompanyDetailResponse from(
            Company company,
            CompanyManager manager,
            long listingCount,
            long activeNegotiationCount,
            long receivedReportCount) {
        return new AdminCompanyDetailResponse(
                company.getId(),
                company.getCompanyName(),
                company.getBusinessNumber(),
                company.getCreatedAt(),
                company.getAccountStatus(),
                company.getVerificationStatus(),
                manager == null ? null : manager.getManagerName(),
                manager == null ? null : manager.getPhone(),
                company.getUser().getLoginId(),
                listingCount,
                activeNegotiationCount,
                receivedReportCount);
    }
}
