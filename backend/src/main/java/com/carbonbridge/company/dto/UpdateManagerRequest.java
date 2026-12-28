// company/dto/UpdateManagerRequest.java
package com.carbonbridge.company.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateManagerRequest(
        @NotBlank @Size(max = 50)
        String managerName,

        @NotNull @Pattern(regexp = "[0-9-]{9,13}")
        String managerPhone) {
}
