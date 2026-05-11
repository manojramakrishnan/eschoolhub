package com.migration.dashboard.dashboard;

import java.math.BigDecimal;

public record PendingStatusResponse(
        Long studentId,
        String studentCode,
        String studentName,
        String standard,
        String latestFeeMonth,
        BigDecimal currentYearPending,
        BigDecimal previousYearPending,
        BigDecimal totalOutstanding,
        BigDecimal advanceAmount,
        String remarks
) {
}
