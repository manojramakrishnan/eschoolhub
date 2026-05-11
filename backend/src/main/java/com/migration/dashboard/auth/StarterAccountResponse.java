package com.migration.dashboard.auth;

public record StarterAccountResponse(
        String fullName,
        String email,
        AccountRole role,
        String passwordHint
) {
}
