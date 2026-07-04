package com.migration.dashboard.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "accounts")
public class Account {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AccountRole role;

    @Column
    private String studentName;

    @Column
    private String gradeName;

    @Column
    private LocalDateTime lastLoginAt;

    protected Account() {
    }

    public Account(String fullName, String email, String password, AccountRole role, String studentName, String gradeName) {
        this.fullName = fullName;
        this.email = email;
        this.password = password;
        this.role = role;
        this.studentName = studentName;
        this.gradeName = gradeName;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getPassword() {
        return password;
    }

    public AccountRole getRole() {
        return role;
    }

    public String getStudentName() {
        return studentName;
    }

    public String getGradeName() {
        return gradeName;
    }

    public LocalDateTime getLastLoginAt() {
        return lastLoginAt;
    }

    public void updateSeedData(String fullName, String email, String password, String studentName, String gradeName) {
        this.fullName = fullName;
        this.email = email;
        this.password = password;
        this.studentName = studentName;
        this.gradeName = gradeName;
    }

    public void markLoggedIn() {
        this.lastLoginAt = LocalDateTime.now();
    }
}
