package com.carbonbridge.admin.dto;

import com.carbonbridge.allocation.AllocationCompany;

public record AllocationCompanyResponse(long id, String companyName, String industry) {
    public static AllocationCompanyResponse from(AllocationCompany company) {
        return new AllocationCompanyResponse(
                company.number(), company.companyName(), company.industry());
    }
}
