package com.migration.dashboard.auth;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class AuthDataInitializer implements CommandLineRunner {

    private final AccountRepository accountRepository;

    public AuthDataInitializer(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    @Override
    public void run(String... args) {
        seedIfMissing(
                "Aarav Mehta",
                "admin@auroraschool.edu",
                "Admin@123",
                AccountRole.ADMIN,
                null,
                null
        );

        seedIfMissing(
                "Priya Raman",
                "parent@auroraschool.edu",
                "Parent@123",
                AccountRole.PARENT,
                "Diya Raman",
                "Grade 5 - Sapphire"
        );
    }

    private void seedIfMissing(
            String fullName,
            String email,
            String password,
            AccountRole role,
            String studentName,
            String gradeName
    ) {
        accountRepository.findByEmailIgnoreCase(email)
                .orElseGet(() -> accountRepository.save(new Account(fullName, email, password, role, studentName, gradeName)));
    }
}
