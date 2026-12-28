package com.carbonbridge.auth.dto;

import com.carbonbridge.auth.business.BusinessInfo;
import com.carbonbridge.auth.business.BusinessNumber;
import com.carbonbridge.company.CompanyName;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SignupRequest(
        @NotBlank @Size(max = 100)
        String companyName,

        @NotBlank
        String businessRegistrationNumber,

        @NotBlank @Size(max = 50)
        String managerName,

        @NotBlank @Size(max = 20)
        String managerPhone,

        @NotBlank @Email @Size(max = 100)
        String email,

        @NotBlank
        String password,

        @NotBlank @Size(max = 50)
        String representativeName,

        @NotBlank @Pattern(regexp = "[0-9]{8}")
        String businessStartDate
) {
    public BusinessInfo toBusinessInfo() {
        return new BusinessInfo(
                BusinessNumber.parse(businessRegistrationNumber),
                new CompanyName(companyName),
                representativeName.strip(),
                businessStartDate);
    }
}
