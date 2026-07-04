package com.migration.dashboard.collection;

import com.migration.dashboard.notification.SmsAlertService;
import com.migration.dashboard.shared.AcademicYearUtil;
import com.migration.dashboard.shared.MonthName;
import com.migration.dashboard.student.Student;
import com.migration.dashboard.student.StudentService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;

@Service
public class FeeCollectionService {

    private final FeeCollectionRepository collectionRepository;
    private final StudentService studentService;
    private final SmsAlertService smsAlertService;

    public FeeCollectionService(FeeCollectionRepository collectionRepository, StudentService studentService, SmsAlertService smsAlertService) {
        this.collectionRepository = collectionRepository;
        this.studentService = studentService;
        this.smsAlertService = smsAlertService;
    }

    public List<FeeCollectionResponse> getCollections() {
        return collectionRepository.findAllByOrderByReceiptEntryDateDescIdDesc().stream()
                .map(FeeCollectionResponse::from)
                .toList();
    }

    public List<FeeCollection> getAllCollectionEntities() {
        return collectionRepository.findAll().stream()
                .sorted(Comparator.comparing(FeeCollection::getReceiptEntryDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(FeeCollection::getId))
                .toList();
    }

    public FeeCollectionResponse createCollection(FeeCollectionRequest request) {
        FeeCollection saved = collectionRepository.save(buildCollection(new FeeCollection(), request));
        smsAlertService.triggerDelayedPaymentAlert(saved);
        return FeeCollectionResponse.from(saved);
    }

    public FeeCollectionResponse updateCollection(Long id, FeeCollectionRequest request) {
        FeeCollection current = collectionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Collection entry not found"));
        FeeCollection saved = collectionRepository.save(buildCollection(current, request));
        smsAlertService.triggerDelayedPaymentAlert(saved);
        return FeeCollectionResponse.from(saved);
    }

    public void replaceAll(List<FeeCollection> collections) {
        collectionRepository.deleteAllInBatch();
        collectionRepository.saveAll(collections);
    }

    private FeeCollection buildCollection(FeeCollection collection, FeeCollectionRequest request) {
        Student student = studentService.getStudentEntity(request.studentId());
        LocalDate receiptDate = request.receiptEntryDate() != null ? request.receiptEntryDate() : LocalDate.now();
        String normalizedMonthPaid = MonthName.normalize(request.monthPaid());
        String normalizedFeeMonth = normalizeFeeMonth(request.feeMonth());
        String academicYear = request.academicYear() == null || request.academicYear().isBlank()
                ? AcademicYearUtil.fromDate(receiptDate)
                : request.academicYear().trim();

        collection.setStudent(student);
        collection.setAcademicYear(academicYear);
        collection.setMonthPaid(normalizedMonthPaid);
        collection.setFeeMonth(normalizedFeeMonth);
        collection.setSiblingCount(request.siblingCount());
        collection.setUsesVan(student.isUsesVan());
        collection.setPaymentMode(blankToNull(request.paymentMode()));
        collection.setReceiptEntryDate(receiptDate);
        collection.setRemarks(blankToNull(request.remarks()));
        collection.setOpeningBalancePreviousYear(nullSafe(request.openingBalancePreviousYear()));
        collection.setPendingCurrentYearPaidAmount(nullSafe(request.pendingCurrentYearPaidAmount()));
        collection.setPendingCurrentYearPaidDate(request.pendingCurrentYearPaidDate());
        collection.setPendingPreviousYearPaidAmount(nullSafe(request.pendingPreviousYearPaidAmount()));
        collection.setPendingPreviousYearPaidDate(request.pendingPreviousYearPaidDate());
        collection.setReconFirstTerm(request.reconFirstTerm());
        collection.setReconSecondTerm(request.reconSecondTerm());
        collection.setReconThirdTerm(request.reconThirdTerm());
        collection.setReconApril(request.reconApril());

        LocalDate feeReferenceDate = resolveFeeReferenceDate(receiptDate, normalizedMonthPaid);
        // Workbook briefing uses the 15th as the fine trigger date for van fee.
        LocalDate vanDueDate = feeReferenceDate.withDayOfMonth(15);
        LocalDate classDueDate = feeReferenceDate.withDayOfMonth(25);

        BigDecimal vanAmount = student.isUsesVan() ? student.getVanFee() : BigDecimal.ZERO;
        BigDecimal classAmount = student.getClassFee();

        LocalDate vanPaidDate = request.vanRemittedDate();
        BigDecimal vanPaid = nullSafe(request.vanRemittedAmount());
        int vanDelay = vanPaidDate == null ? 0 : (int) Math.max(0, ChronoUnit.DAYS.between(vanDueDate, vanPaidDate));
        BigDecimal vanFine = !student.isUsesVan() ? BigDecimal.ZERO : delayFine(vanDelay, 15, 5);
        BigDecimal vanTotal = vanAmount.add(vanFine);
        BigDecimal vanBalance = vanTotal.subtract(vanPaid);

        LocalDate classPaidDate = request.classRemittedDate();
        BigDecimal classPaid = nullSafe(request.classRemittedAmount());
        int classDelay = classPaidDate == null ? 0 : (int) Math.max(0, ChronoUnit.DAYS.between(classDueDate, classPaidDate));
        BigDecimal classFine = delayFine(classDelay, 5, 1);
        BigDecimal classTotal = classAmount.add(classFine);
        BigDecimal classBalance = classTotal.subtract(classPaid);

        BigDecimal currentCyclePending = vanBalance.add(classBalance);
        BigDecimal totalPending = currentCyclePending.add(collection.getOpeningBalancePreviousYear());
        BigDecimal totalPaidAgainstPending = collection.getPendingCurrentYearPaidAmount().add(collection.getPendingPreviousYearPaidAmount());
        BigDecimal currentYearPending = currentCyclePending.subtract(collection.getPendingCurrentYearPaidAmount());
        BigDecimal previousYearPending = collection.getOpeningBalancePreviousYear().subtract(collection.getPendingPreviousYearPaidAmount());
        BigDecimal advanceBalance = totalPending.subtract(totalPaidAgainstPending);

        collection.setVanFineDate(vanDueDate);
        collection.setVanRemittedDate(vanPaidDate);
        collection.setVanDelayDays(vanDelay);
        collection.setVanFineAmount(vanFine);
        collection.setVanTotalToBePaid(vanTotal);
        collection.setVanRemittedAmount(vanPaid);
        collection.setVanBalanceToBePaid(vanBalance);
        collection.setClassFineDate(classDueDate);
        collection.setClassRemittedDate(classPaidDate);
        collection.setClassDelayDays(classDelay);
        collection.setClassFineAmount(classFine);
        collection.setClassTotalToBePaid(classTotal);
        collection.setClassRemittedAmount(classPaid);
        collection.setClassBalanceToBePaid(classBalance);
        collection.setCurrentYearCumulativePending(currentCyclePending);
        collection.setTotalPending(totalPending);
        collection.setTotalToBePaid(totalPending);
        collection.setTotalPaid(totalPaidAgainstPending.add(vanPaid).add(classPaid));
        collection.setCurrentYearPending(currentYearPending);
        collection.setPreviousYearPending(previousYearPending);
        collection.setAdvanceBalance(advanceBalance);
        collection.setDefaulterType(resolveDefaulterType(student, currentCyclePending, vanPaidDate, vanDueDate, classPaidDate, classDueDate));

        return collection;
    }

    private LocalDate resolveFeeReferenceDate(LocalDate fallback, String monthPaid) {
        int monthIndex = MonthName.ACADEMIC_MONTHS.indexOf(MonthName.normalize(monthPaid));
        if (monthIndex < 0) {
            return fallback;
        }

        int year = monthIndex <= 6 ? fallback.getYear() : fallback.getYear() + 1;
        int actualMonth = ((monthIndex + 5) % 12) + 1;
        return LocalDate.of(year, actualMonth, 1);
    }

    private BigDecimal delayFine(int delayDays, int highThreshold, int lowThreshold) {
        if (delayDays > highThreshold) {
            return BigDecimal.valueOf(100);
        }
        if (delayDays > lowThreshold) {
            return BigDecimal.valueOf(50);
        }
        return BigDecimal.ZERO;
    }

    private BigDecimal nullSafe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    private String resolveDefaulterType(
            Student student,
            BigDecimal currentCyclePending,
            LocalDate vanPaidDate,
            LocalDate vanDueDate,
            LocalDate classPaidDate,
            LocalDate classDueDate
    ) {
        if (currentCyclePending.compareTo(BigDecimal.ZERO) > 0) {
            return "red";
        }

        boolean vanLate = student.isUsesVan() && vanPaidDate != null && vanPaidDate.isAfter(vanDueDate);
        boolean classLate = classPaidDate != null && classPaidDate.isAfter(classDueDate);

        if (vanLate || classLate) {
            return "amber";
        }

        return "green";
    }

    private String normalizeFeeMonth(String feeMonth) {
        if (feeMonth == null || feeMonth.isBlank()) {
            return "";
        }
        if (feeMonth.contains("-")) {
            return feeMonth.trim();
        }
        return MonthName.normalize(feeMonth);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
