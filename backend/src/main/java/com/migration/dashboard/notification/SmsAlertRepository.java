package com.migration.dashboard.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SmsAlertRepository extends JpaRepository<SmsAlert, Long> {

    Optional<SmsAlert> findTopByStudentIdOrderByCreatedAtDescIdDesc(Long studentId);

    boolean existsByStudentIdAndFeeMonthAndStatus(Long studentId, String feeMonth, String status);
}
