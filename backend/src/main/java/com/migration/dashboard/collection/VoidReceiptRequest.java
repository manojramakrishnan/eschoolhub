package com.migration.dashboard.collection;

import jakarta.validation.constraints.NotBlank;

public record VoidReceiptRequest(
        @NotBlank String reason
) {
}
