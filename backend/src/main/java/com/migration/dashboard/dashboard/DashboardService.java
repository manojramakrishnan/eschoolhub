package com.migration.dashboard.dashboard;

import com.migration.dashboard.collection.FeeCollection;
import com.migration.dashboard.collection.FeeCollectionService;
import com.migration.dashboard.shared.MonthName;
import com.migration.dashboard.student.Student;
import com.migration.dashboard.student.StudentRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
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
        Map<Long, FeeCollection> latestCollectionByStudent = collections.stream()
                .collect(Collectors.toMap(
                        entry -> entry.getStudent().getId(),
                        Function.identity(),
                        (left, right) -> right,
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

        return new DashboardResponse(
                students.size(),
                collections.size(),
                totalCollected,
                totalOutstanding,
                classSummaries,
                monthSummaries,
                pendingStatuses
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
}
