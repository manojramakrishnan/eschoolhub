package com.migration.dashboard.notification;

import com.migration.dashboard.collection.FeeCollection;
import com.migration.dashboard.student.Student;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Optional;

@Service
public class SmsAlertService {

    private static final Logger log = LoggerFactory.getLogger(SmsAlertService.class);

    private final SmsAlertRepository smsAlertRepository;

    public SmsAlertService(SmsAlertRepository smsAlertRepository) {
        this.smsAlertRepository = smsAlertRepository;
    }

    public void triggerDelayedPaymentAlert(FeeCollection collection) {
        Student student = collection.getStudent();
        BigDecimal outstanding = positive(collection.getCurrentYearPending()).add(positive(collection.getPreviousYearPending()));
        boolean shouldAlert = outstanding.compareTo(BigDecimal.ZERO) > 0
                && ("red".equalsIgnoreCase(collection.getDefaulterType()) || "amber".equalsIgnoreCase(collection.getDefaulterType()));

        if (!shouldAlert) {
            return;
        }

        String status = student.getParentMobile() == null || student.getParentMobile().isBlank() ? "SKIPPED" : "SIMULATED";
        if (smsAlertRepository.existsByStudentIdAndFeeMonthAndStatus(student.getId(), collection.getFeeMonth(), status)) {
            return;
        }

        SmsAlert alert = new SmsAlert();
        alert.setStudent(student);
        alert.setFeeMonth(collection.getFeeMonth());
        alert.setPhoneNumber(student.getParentMobile() == null ? "" : student.getParentMobile());
        alert.setMessage(buildMessage(student, collection, outstanding));
        alert.setStatus(status);
        smsAlertRepository.save(alert);

        if ("SIMULATED".equals(status)) {
            log.info("SMS alert prepared for {} at {}: {}", student.getStudentName(), student.getParentMobile(), alert.getMessage());
        } else {
            log.info("SMS alert skipped for {} because no parent mobile was configured.", student.getStudentName());
        }
    }

    public Optional<SmsAlert> latestForStudent(Long studentId) {
        return smsAlertRepository.findTopByStudentIdOrderByCreatedAtDescIdDesc(studentId);
    }

    private String buildMessage(Student student, FeeCollection collection, BigDecimal outstanding) {
        return "Dear "
                + (student.getParentName() == null || student.getParentName().isBlank() ? "Parent" : student.getParentName())
                + ", fee payment for "
                + student.getStudentName()
                + " is pending for "
                + collection.getFeeMonth()
                + ". Outstanding amount: Rs. "
                + outstanding.stripTrailingZeros().toPlainString()
                + ". Please pay at the earliest.";
    }

    private BigDecimal positive(BigDecimal value) {
        if (value == null || value.compareTo(BigDecimal.ZERO) < 0) {
            return BigDecimal.ZERO;
        }
        return value;
    }
}
