package com.migration.dashboard.schoolclass;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ClassMasterRepository extends JpaRepository<ClassMaster, Long> {

    boolean existsByNameIgnoreCase(String name);

    Optional<ClassMaster> findByNameIgnoreCase(String name);

    List<ClassMaster> findAllByOrderByDisplayOrderAscNameAsc();
}
