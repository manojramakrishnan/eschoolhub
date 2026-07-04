package com.migration.dashboard.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record LoginRequest(
        @NotNull AccountRole role,
        @NotBlank String email,
        @NotBlank String password
) {
}
