package com.migration.dashboard.dashboard;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalStudents,
        long totalCollections,
        BigDecimal totalCollected,
        BigDecimal totalOutstanding,
        List<ClassSummary> classSummaries,
        List<MonthCollectionSummary> monthSummaries,
        List<PendingStatusResponse> pendingStatuses
) {
    public record ClassSummary(
            String standard,
            long studentCount,
            BigDecimal monthlyDemand,
            BigDecimal outstanding
    ) {
    }

    public record MonthCollectionSummary(
            String standard,
            String month,
            long paidCount,
            long unpaidCount
    ) {
    }
}
