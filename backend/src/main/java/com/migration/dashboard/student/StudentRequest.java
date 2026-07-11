package com.migration.dashboard.student;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public record StudentRequest(
        String admissionNo,
        @NotBlank String studentCode,
        @NotBlank String studentName,
        @NotBlank String standard,
        @NotNull Boolean usesVan,
        String vanDiscontinuedFromMonth,
        String gender,
        String siblingReference,
        String boardingPoint,
        String parentName,
        String parentRelation,
        String parentMobile,
        String parentEmail,
        String changeRemark,
        LocalDate effectiveDate,
        @NotNull @DecimalMin("0.0") BigDecimal classFee,
        @NotNull @DecimalMin("0.0") BigDecimal vanFee
) {
}
