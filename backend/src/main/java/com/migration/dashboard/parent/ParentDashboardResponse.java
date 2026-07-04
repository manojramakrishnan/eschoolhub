package com.migration.dashboard.parent;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ParentDashboardResponse(
        String parentName,
        String studentName,
        String standard,
        String parentMobile,
        String feeMonth,
        String defaulterType,
        BigDecimal classPending,
        BigDecimal vanPending,
        BigDecimal currentYearPending,
        BigDecimal previousYearPending,
        BigDecimal totalOutstanding,
        boolean needsAttention,
        String smsStatus,
        String smsMessage,
        LocalDateTime smsTriggeredAt
) {
}
