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
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class FeeCollectionService {

    private static final DateTimeFormatter RECEIPT_NUMBER_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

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
                .filter(entry -> !entry.isReceiptVoided())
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

    public FeeCollectionResponse markReceiptPrinted(Long id) {
        FeeCollection collection = getCollectionEntity(id);
        if (collection.isReceiptVoided()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Voided receipts cannot be reprinted.");
        }
        collection.setReceiptPrintCount((collection.getReceiptPrintCount() == null ? 0 : collection.getReceiptPrintCount()) + 1);
        collection.setLastReceiptPrintedAt(LocalDateTime.now());
        return FeeCollectionResponse.from(collectionRepository.save(collection));
    }

    public FeeCollectionResponse voidReceipt(Long id, VoidReceiptRequest request) {
        FeeCollection collection = getCollectionEntity(id);
        collection.setReceiptVoided(true);
        collection.setVoidReason(request.reason().trim());
        collection.setReceiptVoidedAt(LocalDateTime.now());
        return FeeCollectionResponse.from(collectionRepository.save(collection));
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
        String paymentTenure = normalizePaymentTenure(request.paymentTenure());
        List<String> coveredMonths = resolveCoveredMonths(paymentTenure, normalizedFeeMonth, request.coveredMonths());
        String academicYear = request.academicYear() == null || request.academicYear().isBlank()
                ? AcademicYearUtil.fromDate(receiptDate)
                : request.academicYear().trim();

        collection.setStudent(student);
        if (collection.getReceiptNumber() == null || collection.getReceiptNumber().isBlank()) {
            collection.setReceiptNumber(generateReceiptNumber());
        }
        collection.setAcademicYear(academicYear);
        collection.setMonthPaid(normalizedMonthPaid);
        collection.setFeeMonth(normalizedFeeMonth);
        collection.setPaymentTenure(paymentTenure);
        collection.setCoveredMonths(String.join(",", coveredMonths));
        collection.setSiblingCount(request.siblingCount());
        collection.setUsesVan(student.isUsesVan());
        collection.setPaymentMode(blankToNull(request.paymentMode()));
        collection.setCollectedBy(blankToNull(request.collectedBy()));
        collection.setReceiptEntryDate(receiptDate);
        collection.setRemarks(blankToNull(request.remarks()));
        collection.setDiscountRemarks(blankToNull(request.discountRemarks()));
        collection.setOpeningBalancePreviousYear(nullSafe(request.openingBalancePreviousYear()));
        collection.setPendingCurrentYearPaidAmount(nullSafe(request.pendingCurrentYearPaidAmount()));
        collection.setPendingCurrentYearPaidDate(request.pendingCurrentYearPaidDate());
        collection.setPendingPreviousYearPaidAmount(nullSafe(request.pendingPreviousYearPaidAmount()));
        collection.setPendingPreviousYearPaidDate(request.pendingPreviousYearPaidDate());
        collection.setReconFirstTerm(request.reconFirstTerm());
        collection.setReconSecondTerm(request.reconSecondTerm());
        collection.setReconThirdTerm(request.reconThirdTerm());
        collection.setReconApril(request.reconApril());

        LocalDate feeReferenceDate = resolveFeeReferenceDate(receiptDate, normalizedFeeMonth);
        LocalDate monthEndDate = feeReferenceDate.withDayOfMonth(feeReferenceDate.lengthOfMonth());
        LocalDate vanDueDate = monthEndDate;
        LocalDate classDueDate = monthEndDate;

        int coveredMonthCount = coveredMonths.isEmpty() ? 1 : coveredMonths.size();
        long vanCoveredMonthCount = coveredMonths.stream()
                .filter(month -> isVanApplicable(student, month))
                .count();

        BigDecimal vanAmount = student.isUsesVan()
                ? student.getVanFee().multiply(BigDecimal.valueOf(vanCoveredMonthCount))
                : BigDecimal.ZERO;
        BigDecimal classAmount = student.getClassFee().multiply(BigDecimal.valueOf(coveredMonthCount));

        LocalDate vanPaidDate = request.vanRemittedDate();
        BigDecimal vanPaid = nullSafe(request.vanRemittedAmount());
        int vanDelay = maxDelayDays(coveredMonths, vanPaidDate, receiptDate);
        BigDecimal vanFine = !student.isUsesVan()
                ? BigDecimal.ZERO
                : coveredMonths.stream()
                        .filter(month -> isVanApplicable(student, month))
                        .map(month -> delayFine(delayDaysForMonth(month, vanPaidDate, receiptDate), 15, 5))
                        .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal vanDiscount = capDiscount(nullSafe(request.vanDiscountAmount()), vanAmount.add(vanFine));
        BigDecimal vanTotal = vanAmount.add(vanFine).subtract(vanDiscount);
        BigDecimal vanBalance = vanTotal.subtract(vanPaid);

        LocalDate classPaidDate = request.classRemittedDate();
        BigDecimal classPaid = nullSafe(request.classRemittedAmount());
        int classDelay = maxDelayDays(coveredMonths, classPaidDate, receiptDate);
        BigDecimal classFine = coveredMonths.stream()
                .map(month -> delayFine(delayDaysForMonth(month, classPaidDate, receiptDate), 5, 1))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal classDiscount = capDiscount(nullSafe(request.classDiscountAmount()), classAmount.add(classFine));
        BigDecimal classTotal = classAmount.add(classFine).subtract(classDiscount);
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
        collection.setVanDiscountAmount(vanDiscount);
        collection.setVanBalanceToBePaid(vanBalance);
        collection.setClassFineDate(classDueDate);
        collection.setClassRemittedDate(classPaidDate);
        collection.setClassDelayDays(classDelay);
        collection.setClassFineAmount(classFine);
        collection.setClassTotalToBePaid(classTotal);
        collection.setClassRemittedAmount(classPaid);
        collection.setClassDiscountAmount(classDiscount);
        collection.setClassBalanceToBePaid(classBalance);
        collection.setCurrentYearCumulativePending(currentCyclePending);
        collection.setTotalPending(totalPending);
        collection.setTotalToBePaid(totalPending);
        collection.setTotalPaid(totalPaidAgainstPending.add(vanPaid).add(classPaid));
        collection.setCurrentYearPending(currentYearPending);
        collection.setPreviousYearPending(previousYearPending);
        collection.setAdvanceBalance(advanceBalance);
        collection.setDefaulterType(resolveDefaulterType(student, currentCyclePending, coveredMonths, vanPaidDate, classPaidDate, receiptDate));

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

    private BigDecimal capDiscount(BigDecimal requestedDiscount, BigDecimal payableBeforeDiscount) {
        BigDecimal sanitizedDiscount = nullSafe(requestedDiscount);
        BigDecimal maximumDiscount = nullSafe(payableBeforeDiscount);
        if (sanitizedDiscount.compareTo(maximumDiscount) > 0) {
            return maximumDiscount;
        }
        return sanitizedDiscount;
    }

    private String resolveDefaulterType(
            Student student,
            BigDecimal currentCyclePending,
            List<String> coveredMonths,
            LocalDate vanPaidDate,
            LocalDate classPaidDate,
            LocalDate receiptDate
    ) {
        if (currentCyclePending.compareTo(BigDecimal.ZERO) > 0) {
            return "red";
        }

        boolean vanLate = student.isUsesVan() && coveredMonths.stream()
                .filter(month -> isVanApplicable(student, month))
                .anyMatch(month -> delayDaysForMonth(month, vanPaidDate, receiptDate) > 0);
        boolean classLate = coveredMonths.stream()
                .anyMatch(month -> delayDaysForMonth(month, classPaidDate, receiptDate) > 0);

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

    private String normalizePaymentTenure(String paymentTenure) {
        if (paymentTenure == null || paymentTenure.isBlank()) {
            return "MONTHLY";
        }
        return paymentTenure.trim().toUpperCase(Locale.ENGLISH);
    }

    private List<String> resolveCoveredMonths(String paymentTenure, String feeMonth, List<String> requestedCoveredMonths) {
        return switch (paymentTenure) {
            case "HALF_YEARLY" -> MonthName.sequenceFrom(feeMonth, 6);
            case "YEARLY" -> MonthName.sequenceFrom(feeMonth, 12);
            case "CUSTOM" -> {
                List<String> normalized = MonthName.normalizeDistinct(requestedCoveredMonths);
                yield normalized.isEmpty() ? List.of(feeMonth) : normalized;
            }
            default -> List.of(feeMonth);
        };
    }

    private boolean isVanApplicable(Student student, String month) {
        if (!student.isUsesVan()) {
            return false;
        }
        if (student.getVanDiscontinuedFromMonth() == null || student.getVanDiscontinuedFromMonth().isBlank()) {
            return true;
        }
        return MonthName.academicOrder(month) < MonthName.academicOrder(student.getVanDiscontinuedFromMonth());
    }

    private int delayDaysForMonth(String month, LocalDate paidDate, LocalDate fallbackDate) {
        if (paidDate == null) {
            return 0;
        }
        LocalDate referenceDate = resolveFeeReferenceDate(fallbackDate, month);
        LocalDate dueDate = referenceDate.withDayOfMonth(referenceDate.lengthOfMonth());
        return (int) Math.max(0, ChronoUnit.DAYS.between(dueDate, paidDate));
    }

    private int maxDelayDays(List<String> coveredMonths, LocalDate paidDate, LocalDate fallbackDate) {
        return coveredMonths.stream()
                .mapToInt(month -> delayDaysForMonth(month, paidDate, fallbackDate))
                .max()
                .orElse(0);
    }

    private String generateReceiptNumber() {
        return "SEMS-" + LocalDateTime.now().format(RECEIPT_NUMBER_FORMAT) + "-" + ThreadLocalRandom.current().nextInt(1000, 9999);
    }

    private FeeCollection getCollectionEntity(Long id) {
        return collectionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Collection entry not found"));
    }
}
