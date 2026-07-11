package com.migration.dashboard.schoolclass;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record ClassMasterRequest(
        @NotBlank String name,
        @NotNull @Min(0) Integer displayOrder,
        @NotNull Boolean active
) {
}
