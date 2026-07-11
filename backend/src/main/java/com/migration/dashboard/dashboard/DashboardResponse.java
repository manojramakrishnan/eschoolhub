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
        List<PendingStatusResponse> pendingStatuses,
        String activeAcademicYear,
        List<String> cumulativeMonths,
        List<CombinedStatusSummary> classCombinedStatuses,
        List<CumulativeBucketSummary> classCumulativeStatuses,
        List<OldPendingTrendPoint> oldPendingTrend,
        List<VanCombinedStatusSummary> vanCombinedStatuses,
        List<CumulativeBucketSummary> vanCumulativeStatuses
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

    public record CombinedStatusSummary(
            String standard,
            long quantity,
            List<MonthStatus> monthStatuses
    ) {
    }

    public record VanCombinedStatusSummary(
            String standard,
            long quantity,
            long users,
            List<MonthStatus> monthStatuses
    ) {
    }

    public record MonthStatus(
            String month,
            long paidCount,
            long unpaidCount
    ) {
    }

    public record CumulativeBucketSummary(
            String standard,
            long quantity,
            List<Long> bucketCounts
    ) {
    }

    public record OldPendingTrendPoint(
            String periodLabel,
            BigDecimal remainingAmount
    ) {
    }
}
