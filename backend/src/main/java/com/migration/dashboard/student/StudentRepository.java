package com.migration.dashboard.student;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {

    Optional<Student> findByStudentCode(String studentCode);

    Optional<Student> findFirstByStudentNameIgnoreCase(String studentName);

    boolean existsByStudentCode(String studentCode);

    boolean existsByStudentCodeAndIdNot(String studentCode, Long id);

    boolean existsByAdmissionNoIgnoreCase(String admissionNo);

    boolean existsByAdmissionNoIgnoreCaseAndIdNot(String admissionNo, Long id);

    List<Student> findBySiblingReferenceIgnoreCase(String siblingReference);
}
