package com.carbonbridge.company.dto;

public record CompanyProfileResponse(
        String companyName,
        String businessRegistrationNumber,
        String representativeName,
        String address,
        String verificationStatus,
        String managerName,
        String managerPhone,
        String loginEmail) {
}