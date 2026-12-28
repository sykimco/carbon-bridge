package com.carbonbridge.auth.dto;

import com.carbonbridge.auth.business.BusinessInfo;
import com.carbonbridge.auth.business.BusinessNumber;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record BusinessCheckRequest(
        @NotBlank
        String businessRegistrationNumber,

        @NotBlank @Size(max = 50)
        String representativeName,

        @NotBlank @Pattern(regexp = "[0-9]{8}")
        String businessStartDate
) {
    public BusinessInfo toBusinessInfo() {
        return new BusinessInfo(
                BusinessNumber.parse(businessRegistrationNumber),
                representativeName.strip(),
                businessStartDate);
    }
}
