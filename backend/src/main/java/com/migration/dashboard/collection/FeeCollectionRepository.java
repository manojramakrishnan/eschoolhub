package com.migration.dashboard.collection;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeeCollectionRepository extends JpaRepository<FeeCollection, Long> {

    List<FeeCollection> findAllByOrderByReceiptEntryDateDescIdDesc();

    List<FeeCollection> findByStudentIdOrderByReceiptEntryDateDescIdDesc(Long studentId);
}
