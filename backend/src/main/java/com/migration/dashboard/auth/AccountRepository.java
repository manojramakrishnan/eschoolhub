package com.migration.dashboard.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<Account, Long> {

    Optional<Account> findByEmailIgnoreCase(String email);
    Optional<Account> findFirstByRole(AccountRole role);

    List<Account> findAllByOrderByRoleAscFullNameAsc();
}
