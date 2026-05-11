package com.migration.dashboard.auth;

public record LoginResponse(
        boolean success,
        String message,
        String displayName,
        AccountRole role,
        String headline,
        String summary
) {
}
