package com.migration.dashboard.collection;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record FeeCollectionRequest(
        @NotNull Long studentId,
        String academicYear,
        @NotBlank String monthPaid,
        @NotBlank String feeMonth,
        String paymentTenure,
        List<String> coveredMonths,
        Integer siblingCount,
        String defaulterType,
        String paymentMode,
        String collectedBy,
        LocalDate vanRemittedDate,
        @NotNull @DecimalMin("0.0") BigDecimal vanRemittedAmount,
        @NotNull @DecimalMin("0.0") BigDecimal vanDiscountAmount,
        LocalDate classRemittedDate,
        @NotNull @DecimalMin("0.0") BigDecimal classRemittedAmount,
        @NotNull @DecimalMin("0.0") BigDecimal classDiscountAmount,
        @NotNull @DecimalMin("0.0") BigDecimal openingBalancePreviousYear,
        @NotNull @DecimalMin("0.0") BigDecimal pendingCurrentYearPaidAmount,
        LocalDate pendingCurrentYearPaidDate,
        @NotNull @DecimalMin("0.0") BigDecimal pendingPreviousYearPaidAmount,
        LocalDate pendingPreviousYearPaidDate,
        LocalDate paymentDate,
        LocalDate receiptEntryDate,
        String discountRemarks,
        String remarks,
        @DecimalMin("0.0") BigDecimal reconFirstTerm,
        @DecimalMin("0.0") BigDecimal reconSecondTerm,
        @DecimalMin("0.0") BigDecimal reconThirdTerm,
        @DecimalMin("0.0") BigDecimal reconApril
) {
}
