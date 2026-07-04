package com.migration.dashboard.student;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record StudentChangeRequestResponse(
        Long id,
        Long studentId,
        ChangeOperation operation,
        ChangeApprovalStatus approvalStatus,
        String studentCode,
        String studentName,
        String standard,
        BigDecimal classFee,
        BigDecimal vanFee,
        BigDecimal totalFee,
        String changeRemark,
        LocalDate effectiveDate,
        LocalDateTime requestedAt,
        LocalDateTime reviewedAt
) {
    public static StudentChangeRequestResponse from(StudentChangeRequestEntity entity) {
        return new StudentChangeRequestResponse(
                entity.getId(),
                entity.getStudent() != null ? entity.getStudent().getId() : null,
                entity.getOperation(),
                entity.getApprovalStatus(),
                entity.getStudentCode(),
                entity.getStudentName(),
                entity.getStandard(),
                entity.getClassFee(),
                entity.getVanFee(),
                entity.getTotalFee(),
                entity.getChangeRemark(),
                entity.getEffectiveDate(),
                entity.getRequestedAt(),
                entity.getReviewedAt()
        );
    }
}
