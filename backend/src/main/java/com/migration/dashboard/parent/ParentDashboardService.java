package com.migration.dashboard.parent;

import com.migration.dashboard.auth.Account;
import com.migration.dashboard.auth.AccountRepository;
import com.migration.dashboard.auth.AccountRole;
import com.migration.dashboard.collection.FeeCollection;
import com.migration.dashboard.collection.FeeCollectionRepository;
import com.migration.dashboard.notification.SmsAlert;
import com.migration.dashboard.notification.SmsAlertService;
import com.migration.dashboard.student.Student;
import com.migration.dashboard.student.StudentService;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class ParentDashboardService {

    private final AccountRepository accountRepository;
    private final StudentService studentService;
    private final FeeCollectionRepository feeCollectionRepository;
    private final SmsAlertService smsAlertService;

    public ParentDashboardService(
            AccountRepository accountRepository,
            StudentService studentService,
            FeeCollectionRepository feeCollectionRepository,
            SmsAlertService smsAlertService
    ) {
        this.accountRepository = accountRepository;
        this.studentService = studentService;
        this.feeCollectionRepository = feeCollectionRepository;
        this.smsAlertService = smsAlertService;
    }

    public ParentDashboardResponse getDashboard(String email) {
        Account account = accountRepository.findByEmailIgnoreCase(email == null ? "" : email.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent account not found."));

        if (account.getRole() != AccountRole.PARENT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dashboard is available only for parent accounts.");
        }

        Student student = studentService.findByStudentName(account.getStudentName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No student record is linked to this parent account yet."));

        Optional<FeeCollection> latestCollection = feeCollectionRepository.findByStudentIdOrderByReceiptEntryDateDescIdDesc(student.getId()).stream()
                .max(this::compareCollectionsByLatestState);
        Optional<SmsAlert> latestAlert = smsAlertService.latestForStudent(student.getId());

        BigDecimal classPending = positive(latestCollection.map(FeeCollection::getClassBalanceToBePaid).orElse(BigDecimal.ZERO));
        BigDecimal vanPending = positive(latestCollection.map(FeeCollection::getVanBalanceToBePaid).orElse(BigDecimal.ZERO));
        BigDecimal currentYearPending = latestCollection.map(FeeCollection::getCurrentYearPending).orElse(BigDecimal.ZERO);
        BigDecimal previousYearPending = latestCollection.map(FeeCollection::getPreviousYearPending).orElse(BigDecimal.ZERO);
        BigDecimal totalOutstanding = positive(currentYearPending).add(positive(previousYearPending));

        return new ParentDashboardResponse(
                student.getParentName(),
                student.getStudentName(),
                student.getStandard(),
                student.getParentMobile(),
                latestCollection.map(FeeCollection::getFeeMonth).orElse(""),
                latestCollection.map(FeeCollection::getDefaulterType).orElse("green"),
                classPending,
                vanPending,
                currentYearPending,
                previousYearPending,
                totalOutstanding,
                totalOutstanding.compareTo(BigDecimal.ZERO) > 0,
                latestAlert.map(SmsAlert::getStatus).orElse("Not triggered"),
                latestAlert.map(SmsAlert::getMessage).orElse("No delayed payment SMS has been generated yet."),
                latestAlert.map(SmsAlert::getCreatedAt).orElse(null)
        );
    }

    private BigDecimal positive(BigDecimal value) {
        if (value == null || value.compareTo(BigDecimal.ZERO) < 0) {
            return BigDecimal.ZERO;
        }
        return value;
    }

    private int compareCollectionsByLatestState(FeeCollection left, FeeCollection right) {
        LocalDateTime leftUpdated = left.getUpdatedAt();
        LocalDateTime rightUpdated = right.getUpdatedAt();
        int updatedComparison = compareNullable(leftUpdated, rightUpdated);
        if (updatedComparison != 0) {
            return updatedComparison;
        }

        LocalDateTime leftCreated = left.getCreatedAt();
        LocalDateTime rightCreated = right.getCreatedAt();
        int createdComparison = compareNullable(leftCreated, rightCreated);
        if (createdComparison != 0) {
            return createdComparison;
        }

        LocalDate leftReceipt = left.getReceiptEntryDate();
        LocalDate rightReceipt = right.getReceiptEntryDate();
        int receiptComparison = compareNullable(leftReceipt, rightReceipt);
        if (receiptComparison != 0) {
            return receiptComparison;
        }

        return compareNullable(left.getId(), right.getId());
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
