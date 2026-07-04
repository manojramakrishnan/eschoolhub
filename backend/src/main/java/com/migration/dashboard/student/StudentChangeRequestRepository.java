package com.migration.dashboard.student;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StudentChangeRequestRepository extends JpaRepository<StudentChangeRequestEntity, Long> {

    List<StudentChangeRequestEntity> findAllByOrderByRequestedAtDescIdDesc();
}
