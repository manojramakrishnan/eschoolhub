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
        seedAccount(
                "admin",
                "admin",
                "admin@123",
                AccountRole.ADMIN,
                null,
                null
        );

        seedAccount(
                "parent",
                "parent",
                "parent@123",
                AccountRole.PARENT,
                "Parent Portal Student",
                "Class I"
        );
    }

    private void seedAccount(
            String fullName,
            String email,
            String password,
            AccountRole role,
            String studentName,
            String gradeName
    ) {
        Account account = accountRepository.findByEmailIgnoreCase(email)
                .or(() -> accountRepository.findFirstByRole(role))
                .orElseGet(() -> new Account(fullName, email, password, role, studentName, gradeName));

        account.updateSeedData(fullName, email, password, studentName, gradeName);
        accountRepository.save(account);
    }
}
