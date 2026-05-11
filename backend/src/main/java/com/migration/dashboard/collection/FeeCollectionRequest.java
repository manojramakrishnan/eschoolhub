package com.migration.dashboard.collection;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public record FeeCollectionRequest(
        @NotNull Long studentId,
        String academicYear,
        @NotBlank String monthPaid,
        @NotBlank String feeMonth,
        Integer siblingCount,
        String defaulterType,
        String paymentMode,
        LocalDate vanRemittedDate,
        @NotNull @DecimalMin("0.0") BigDecimal vanRemittedAmount,
        LocalDate classRemittedDate,
        @NotNull @DecimalMin("0.0") BigDecimal classRemittedAmount,
        @NotNull @DecimalMin("0.0") BigDecimal openingBalancePreviousYear,
        @NotNull @DecimalMin("0.0") BigDecimal pendingCurrentYearPaidAmount,
        LocalDate pendingCurrentYearPaidDate,
        @NotNull @DecimalMin("0.0") BigDecimal pendingPreviousYearPaidAmount,
        LocalDate pendingPreviousYearPaidDate,
        LocalDate receiptEntryDate,
        String remarks,
        @DecimalMin("0.0") BigDecimal reconFirstTerm,
        @DecimalMin("0.0") BigDecimal reconSecondTerm,
        @DecimalMin("0.0") BigDecimal reconThirdTerm,
        @DecimalMin("0.0") BigDecimal reconApril
) {
}
