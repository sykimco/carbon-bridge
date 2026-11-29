package com.carbonbridge.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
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
        String password
) {
}
