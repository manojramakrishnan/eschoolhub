package com.migration.dashboard.student;

import java.math.BigDecimal;
import java.time.LocalDate;

public record StudentResponse(
        Long id,
        String admissionNo,
        String studentCode,
        String studentName,
        String standard,
        boolean usesVan,
        String vanDiscontinuedFromMonth,
        String gender,
        String siblingReference,
        String boardingPoint,
        String parentName,
        String parentRelation,
        String parentMobile,
        String parentEmail,
        String lastChangeRemark,
        LocalDate lastChangeEffectiveDate,
        BigDecimal classFee,
        BigDecimal vanFee,
        BigDecimal totalFee,
        int siblingCount
) {
    public static StudentResponse from(Student student) {
        return from(student, 0);
    }

    public static StudentResponse from(Student student, int siblingCount) {
        return new StudentResponse(
                student.getId(),
                student.getAdmissionNo(),
                student.getStudentCode(),
                student.getStudentName(),
                student.getStandard(),
                student.isUsesVan(),
                student.getVanDiscontinuedFromMonth(),
                student.getGender(),
                student.getSiblingReference(),
                student.getBoardingPoint(),
                student.getParentName(),
                student.getParentRelation(),
                student.getParentMobile(),
                student.getParentEmail(),
                student.getLastChangeRemark(),
                student.getLastChangeEffectiveDate(),
                student.getClassFee(),
                student.getVanFee(),
                student.getTotalFee(),
                siblingCount
        );
    }
}
