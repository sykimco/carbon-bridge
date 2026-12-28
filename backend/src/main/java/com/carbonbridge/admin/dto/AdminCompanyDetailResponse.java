package com.carbonbridge.admin.dto;

import com.carbonbridge.allocation.AllocationCompany;
import com.carbonbridge.company.entity.Company;
import com.carbonbridge.company.entity.CompanyManager;

import java.time.LocalDateTime;

/** 담당자, 이메일, 할당 명단, 제출 서류는 추가 조회가 필요해 목록에는 넣지 않고 상세에서만 내려준다. */
public record AdminCompanyDetailResponse(
        Long id,
        String companyName,
        String businessNumber,
        LocalDateTime createdAt,
        Company.AccountStatus accountStatus,
        Company.VerificationStatus verificationStatus,
        LocalDateTime verificationRequestedAt,
        AllocationMatch allocationMatch,
        String documentName,
        String managerName,
        String managerPhone,
        String loginEmail,
        long listingCount,
        long activeNegotiationCount,
        long receivedReportCount) {

    public record AllocationMatch(String companyName, String industry) {
        private static AllocationMatch from(AllocationCompany listed) {
            return new AllocationMatch(listed.companyName(), listed.industry());
        }
    }

    public static AdminCompanyDetailResponse from(
            Company company,
            CompanyManager manager,
            AllocationCompany listed,
            String documentName,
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
                company.getVerificationRequestedAt(),
                listed == null ? null : AllocationMatch.from(listed),
                documentName,
                manager == null ? null : manager.getManagerName(),
                manager == null ? null : manager.getPhone(),
                company.getUser().getLoginId(),
                listingCount,
                activeNegotiationCount,
                receivedReportCount);
    }
}
