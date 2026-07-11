package com.migration.dashboard.dashboard;

import com.migration.dashboard.collection.FeeCollection;
import com.migration.dashboard.collection.FeeCollectionService;
import com.migration.dashboard.shared.MonthName;
import com.migration.dashboard.student.Student;
import com.migration.dashboard.student.StudentRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class DashboardService {

    private final StudentRepository studentRepository;
    private final FeeCollectionService feeCollectionService;

    public DashboardService(StudentRepository studentRepository, FeeCollectionService feeCollectionService) {
        this.studentRepository = studentRepository;
        this.feeCollectionService = feeCollectionService;
    }

    public DashboardResponse getDashboard() {
        List<Student> students = studentRepository.findAll();
        List<FeeCollection> collections = feeCollectionService.getAllCollectionEntities();
        String activeAcademicYear = resolveActiveAcademicYear(collections);
        List<FeeCollection> activeAcademicYearCollections = collections.stream()
                .filter(entry -> Objects.equals(activeAcademicYear, entry.getAcademicYear()))
                .toList();
        List<String> cumulativeMonths = determineCumulativeMonths(activeAcademicYearCollections);
        Map<Long, FeeCollection> latestCollectionByStudent = collections.stream()
                .collect(Collectors.toMap(
                        entry -> entry.getStudent().getId(),
                        Function.identity(),
                        this::latestCollection,
                        LinkedHashMap::new
                ));

        BigDecimal totalCollected = collections.stream()
                .map(FeeCollection::getTotalPaid)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalOutstanding = latestCollectionByStudent.values().stream()
                .map(entry -> positive(entry.getAdvanceBalance()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<DashboardResponse.ClassSummary> classSummaries = students.stream()
                .collect(Collectors.groupingBy(Student::getStandard, LinkedHashMap::new, Collectors.toList()))
                .entrySet()
                .stream()
                .sorted(Map.Entry.comparingByKey())
                .map(entry -> {
                    BigDecimal demand = entry.getValue().stream()
                            .map(Student::getTotalFee)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal outstanding = entry.getValue().stream()
                            .map(Student::getId)
                            .map(latestCollectionByStudent::get)
                            .filter(item -> item != null)
                            .map(FeeCollection::getAdvanceBalance)
                            .map(this::positive)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    return new DashboardResponse.ClassSummary(entry.getKey(), entry.getValue().size(), demand, outstanding);
                })
                .toList();

        List<DashboardResponse.MonthCollectionSummary> monthSummaries = buildMonthSummaries(students, collections);

        List<PendingStatusResponse> pendingStatuses = latestCollectionByStudent.values().stream()
                .map(entry -> new PendingStatusResponse(
                        entry.getStudent().getId(),
                        entry.getStudent().getStudentCode(),
                        entry.getStudent().getStudentName(),
                        entry.getStudent().getStandard(),
                        entry.getFeeMonth(),
                        positive(entry.getCurrentYearPending()),
                        positive(entry.getPreviousYearPending()),
                        positive(entry.getAdvanceBalance()),
                        advance(entry.getAdvanceBalance()),
                        entry.getRemarks()
                ))
                .sorted(Comparator.comparing(PendingStatusResponse::totalOutstanding).reversed()
                        .thenComparing(PendingStatusResponse::studentName))
                .toList();

        List<DashboardResponse.CombinedStatusSummary> classCombinedStatuses = buildClassCombinedStatuses(students, activeAcademicYearCollections, cumulativeMonths);
        List<DashboardResponse.CumulativeBucketSummary> classCumulativeStatuses = buildClassCumulativeStatuses(students, activeAcademicYearCollections, cumulativeMonths);
        List<DashboardResponse.OldPendingTrendPoint> oldPendingTrend = buildOldPendingTrend(students, activeAcademicYearCollections);
        List<DashboardResponse.VanCombinedStatusSummary> vanCombinedStatuses = buildVanCombinedStatuses(students, activeAcademicYearCollections, cumulativeMonths);
        List<DashboardResponse.CumulativeBucketSummary> vanCumulativeStatuses = buildVanCumulativeStatuses(students, activeAcademicYearCollections, cumulativeMonths);

        return new DashboardResponse(
                students.size(),
                collections.size(),
                totalCollected,
                totalOutstanding,
                classSummaries,
                monthSummaries,
                pendingStatuses,
                activeAcademicYear,
                cumulativeMonths,
                classCombinedStatuses,
                classCumulativeStatuses,
                oldPendingTrend,
                vanCombinedStatuses,
                vanCumulativeStatuses
        );
    }

    private List<DashboardResponse.MonthCollectionSummary> buildMonthSummaries(List<Student> students, List<FeeCollection> collections) {
        Map<String, Long> studentCountByClass = students.stream()
                .collect(Collectors.groupingBy(Student::getStandard, LinkedHashMap::new, Collectors.counting()));

        Map<String, Map<String, Long>> paidByClassMonth = new LinkedHashMap<>();
        for (FeeCollection collection : collections) {
            boolean paid = collection.getClassBalanceToBePaid().compareTo(BigDecimal.ZERO) <= 0
                    && collection.getVanBalanceToBePaid().compareTo(BigDecimal.ZERO) <= 0;
            if (!paid) {
                continue;
            }
            paidByClassMonth
                    .computeIfAbsent(collection.getStudent().getStandard(), ignored -> new LinkedHashMap<>())
                    .merge(MonthName.normalize(collection.getMonthPaid()), 1L, Long::sum);
        }

        List<DashboardResponse.MonthCollectionSummary> items = new ArrayList<>();
        studentCountByClass.forEach((standard, count) -> {
            for (String month : MonthName.ACADEMIC_MONTHS) {
                long paid = paidByClassMonth.getOrDefault(standard, Map.of()).getOrDefault(month, 0L);
                items.add(new DashboardResponse.MonthCollectionSummary(standard, month, paid, Math.max(0, count - paid)));
            }
        });
        return items;
    }

    private BigDecimal positive(BigDecimal value) {
        return value == null || value.signum() < 0 ? BigDecimal.ZERO : value;
    }

    private BigDecimal advance(BigDecimal value) {
        return value != null && value.signum() < 0 ? value.abs() : BigDecimal.ZERO;
    }

    private List<DashboardResponse.CombinedStatusSummary> buildClassCombinedStatuses(
            List<Student> students,
            List<FeeCollection> collections,
            List<String> months
    ) {
        Map<String, Map<String, FeeCollection>> latestByStudentAndMonth = latestByStudentAndMonth(collections);

        return students.stream()
                .collect(Collectors.groupingBy(Student::getStandard, LinkedHashMap::new, Collectors.toList()))
                .entrySet()
                .stream()
                .map(entry -> new DashboardResponse.CombinedStatusSummary(
                        entry.getKey(),
                        entry.getValue().size(),
                        months.stream()
                                .map(month -> buildMonthStatus(entry.getValue(), latestByStudentAndMonth, month, false))
                                .toList()
                ))
                .toList();
    }

    private List<DashboardResponse.VanCombinedStatusSummary> buildVanCombinedStatuses(
            List<Student> students,
            List<FeeCollection> collections,
            List<String> months
    ) {
        Map<String, Map<String, FeeCollection>> latestByStudentAndMonth = latestByStudentAndMonth(collections);

        return students.stream()
                .collect(Collectors.groupingBy(Student::getStandard, LinkedHashMap::new, Collectors.toList()))
                .entrySet()
                .stream()
                .map(entry -> {
                    List<Student> vanUsers = entry.getValue().stream()
                            .filter(Student::isUsesVan)
                            .toList();
                    return new DashboardResponse.VanCombinedStatusSummary(
                            entry.getKey(),
                            entry.getValue().size(),
                            vanUsers.size(),
                            months.stream()
                                    .map(month -> buildMonthStatus(vanUsers, latestByStudentAndMonth, month, true))
                                    .toList()
                    );
                })
                .toList();
    }

    private DashboardResponse.MonthStatus buildMonthStatus(
            List<Student> students,
            Map<String, Map<String, FeeCollection>> latestByStudentAndMonth,
            String month,
            boolean vanOnly
    ) {
        long paidCount = students.stream()
                .filter(student -> isMonthPaid(student, latestByStudentAndMonth, month, vanOnly))
                .count();
        return new DashboardResponse.MonthStatus(month, paidCount, Math.max(0, students.size() - paidCount));
    }

    private List<DashboardResponse.CumulativeBucketSummary> buildClassCumulativeStatuses(
            List<Student> students,
            List<FeeCollection> collections,
            List<String> months
    ) {
        Map<String, Map<String, FeeCollection>> latestByStudentAndMonth = latestByStudentAndMonth(collections);
        return buildCumulativeBucketStatuses(
                students.stream()
                        .collect(Collectors.groupingBy(Student::getStandard, LinkedHashMap::new, Collectors.toList())),
                latestByStudentAndMonth,
                months,
                false
        );
    }

    private List<DashboardResponse.CumulativeBucketSummary> buildVanCumulativeStatuses(
            List<Student> students,
            List<FeeCollection> collections,
            List<String> months
    ) {
        Map<String, Map<String, FeeCollection>> latestByStudentAndMonth = latestByStudentAndMonth(collections);
        Map<String, List<Student>> byClass = students.stream()
                .filter(Student::isUsesVan)
                .collect(Collectors.groupingBy(Student::getStandard, LinkedHashMap::new, Collectors.toList()));
        return buildCumulativeBucketStatuses(byClass, latestByStudentAndMonth, months, true);
    }

    private List<DashboardResponse.CumulativeBucketSummary> buildCumulativeBucketStatuses(
            Map<String, List<Student>> studentsByClass,
            Map<String, Map<String, FeeCollection>> latestByStudentAndMonth,
            List<String> months,
            boolean vanOnly
    ) {
        return studentsByClass.entrySet().stream()
                .map(entry -> {
                    List<Long> buckets = new ArrayList<>();
                    for (int monthCount = 1; monthCount <= MonthName.ACADEMIC_MONTHS.size(); monthCount += 1) {
                        final int bucketValue = monthCount;
                        long count = entry.getValue().stream()
                                .map(student -> countUnpaidMonths(student, latestByStudentAndMonth, months, vanOnly))
                                .filter(unpaidMonths -> unpaidMonths == bucketValue)
                                .count();
                        buckets.add(count);
                    }
                    return new DashboardResponse.CumulativeBucketSummary(entry.getKey(), entry.getValue().size(), buckets);
                })
                .toList();
    }

    private int countUnpaidMonths(
            Student student,
            Map<String, Map<String, FeeCollection>> latestByStudentAndMonth,
            List<String> months,
            boolean vanOnly
    ) {
        int unpaid = 0;
        for (String month : months) {
            if (!isMonthPaid(student, latestByStudentAndMonth, month, vanOnly)) {
                unpaid += 1;
            }
        }
        return unpaid;
    }

    private boolean isMonthPaid(
            Student student,
            Map<String, Map<String, FeeCollection>> latestByStudentAndMonth,
            String month,
            boolean vanOnly
    ) {
        FeeCollection collection = latestByStudentAndMonth
                .getOrDefault(String.valueOf(student.getId()), Map.of())
                .get(month);
        if (collection == null) {
            return false;
        }
        if (vanOnly) {
            return collection.isUsesVan() && positive(collection.getVanBalanceToBePaid()).compareTo(BigDecimal.ZERO) <= 0;
        }
        return positive(collection.getClassBalanceToBePaid()).compareTo(BigDecimal.ZERO) <= 0;
    }

    private Map<String, Map<String, FeeCollection>> latestByStudentAndMonth(List<FeeCollection> collections) {
        Map<String, Map<String, FeeCollection>> result = new LinkedHashMap<>();
        for (FeeCollection collection : collections) {
            String studentId = String.valueOf(collection.getStudent().getId());
            String month = MonthName.normalize(collection.getFeeMonth());
            result.computeIfAbsent(studentId, ignored -> new LinkedHashMap<>())
                    .merge(month, collection, this::latestCollection);
        }
        return result;
    }

    private FeeCollection latestCollection(FeeCollection left, FeeCollection right) {
        LocalDateTime leftUpdated = left.getUpdatedAt();
        LocalDateTime rightUpdated = right.getUpdatedAt();
        int updatedComparison = compareNullable(leftUpdated, rightUpdated);
        if (updatedComparison != 0) {
            return updatedComparison >= 0 ? left : right;
        }

        LocalDateTime leftCreated = left.getCreatedAt();
        LocalDateTime rightCreated = right.getCreatedAt();
        int createdComparison = compareNullable(leftCreated, rightCreated);
        if (createdComparison != 0) {
            return createdComparison >= 0 ? left : right;
        }

        LocalDate leftDate = left.getReceiptEntryDate();
        LocalDate rightDate = right.getReceiptEntryDate();
        int comparison = compareNullable(leftDate, rightDate);
        if (comparison != 0) {
            return comparison >= 0 ? left : right;
        }
        int idComparison = compareNullable(left.getId(), right.getId());
        return idComparison >= 0 ? left : right;
    }

    private List<DashboardResponse.OldPendingTrendPoint> buildOldPendingTrend(List<Student> students, List<FeeCollection> collections) {
        BigDecimal openingBalance = students.stream()
                .map(Student::getId)
                .map(studentId -> collections.stream()
                        .filter(entry -> Objects.equals(entry.getStudent().getId(), studentId))
                        .map(FeeCollection::getOpeningBalancePreviousYear)
                        .filter(Objects::nonNull)
                        .max(Comparator.naturalOrder())
                        .orElse(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> paidByPeriod = new LinkedHashMap<>();
        collections.stream()
                .filter(entry -> entry.getPendingPreviousYearPaidDate() != null)
                .filter(entry -> entry.getPendingPreviousYearPaidAmount() != null && entry.getPendingPreviousYearPaidAmount().compareTo(BigDecimal.ZERO) > 0)
                .sorted(Comparator.comparing(FeeCollection::getPendingPreviousYearPaidDate))
                .forEach(entry -> paidByPeriod.merge(
                        formatWeekLabel(entry.getPendingPreviousYearPaidDate()),
                        entry.getPendingPreviousYearPaidAmount(),
                        BigDecimal::add
                ));

        if (openingBalance.compareTo(BigDecimal.ZERO) <= 0 && paidByPeriod.isEmpty()) {
            return List.of();
        }

        List<DashboardResponse.OldPendingTrendPoint> trend = new ArrayList<>();
        BigDecimal remaining = openingBalance;
        trend.add(new DashboardResponse.OldPendingTrendPoint("Opening Balance", remaining));
        for (Map.Entry<String, BigDecimal> entry : paidByPeriod.entrySet()) {
            remaining = positive(remaining.subtract(entry.getValue()));
            trend.add(new DashboardResponse.OldPendingTrendPoint(entry.getKey(), remaining));
        }
        return trend;
    }

    private String resolveActiveAcademicYear(List<FeeCollection> collections) {
        return collections.stream()
                .map(FeeCollection::getAcademicYear)
                .filter(value -> value != null && !value.isBlank())
                .max(Comparator.comparingInt(this::academicYearSortValue))
                .orElse("");
    }

    private int academicYearSortValue(String value) {
        String digits = value == null ? "" : value.replaceAll("[^0-9]", "");
        if (digits.length() >= 4) {
            return Integer.parseInt(digits.substring(0, 4));
        }
        return Integer.MIN_VALUE;
    }

    private List<String> determineCumulativeMonths(List<FeeCollection> collections) {
        return MonthName.ACADEMIC_MONTHS.subList(0, 10);
    }

    private String formatWeekLabel(LocalDate date) {
        int weekOfMonth = ((date.getDayOfMonth() - 1) / 7) + 1;
        return MonthName.normalize(date.getMonth().name()) + " Wk-" + weekOfMonth;
    }

    private <T extends Comparable<? super T>> int compareNullable(T left, T right) {
        if (left == null && right == null) {
            return 0;
        }
        if (left == null) {
            return -1;
        }
        if (right == null) {
            return 1;
        }
        return left.compareTo(right);
    }
}
