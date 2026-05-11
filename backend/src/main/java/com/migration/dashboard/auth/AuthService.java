package com.migration.dashboard.auth;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class AuthService {

    private final AccountRepository accountRepository;

    public AuthService(AccountRepository accountRepository) {
        this.accountRepository = accountRepository;
    }

    public LoginResponse login(LoginRequest request) {
        Account account = accountRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found."));

        if (account.getRole() != request.role()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Use the correct portal for this account.");
        }

        if (!account.getPassword().equals(request.password())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Incorrect password.");
        }

        account.markLoggedIn();
        accountRepository.save(account);

        return new LoginResponse(
                true,
                "Login successful.",
                account.getFullName(),
                account.getRole(),
                account.getRole() == AccountRole.ADMIN ? "School command center is ready." : "Family dashboard is ready.",
                buildSummary(account)
        );
    }

    public List<StarterAccountResponse> starterAccounts() {
        return accountRepository.findAllByOrderByRoleAscFullNameAsc().stream()
                .map(account -> new StarterAccountResponse(
                        account.getFullName(),
                        account.getEmail(),
                        account.getRole(),
                        account.getPassword()
                ))
                .toList();
    }

    private String buildSummary(Account account) {
        if (account.getRole() == AccountRole.ADMIN) {
            return "You are signed in as an administrator and can continue by adding modules like admissions, fees, transport, attendance, and staff management.";
        }

        return "You are signed in as a parent for " + account.getStudentName() + " in " + account.getGradeName()
                + ", ready for attendance, notices, fee status, homework, and progress tracking.";
    }
}
