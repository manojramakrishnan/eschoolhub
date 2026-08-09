package com.migration.dashboard.collection;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeeCollectionRepository extends JpaRepository<FeeCollection, Long> {

    List<FeeCollection> findAllByOrderByReceiptEntryDateDescIdDesc();

    List<FeeCollection> findByStudentIdOrderByReceiptEntryDateDescIdDesc(Long studentId);

    boolean existsByReceiptNumber(String receiptNumber);

    java.util.Optional<FeeCollection> findTopByOrderByIdDesc();
}
