package com.migration.dashboard.student;

import java.math.BigDecimal;

public record StudentResponse(
        Long id,
        String admissionNo,
        String studentCode,
        String studentName,
        String standard,
        boolean usesVan,
        String gender,
        String siblingReference,
        String boardingPoint,
        BigDecimal classFee,
        BigDecimal vanFee,
        BigDecimal totalFee
) {
    public static StudentResponse from(Student student) {
        return new StudentResponse(
                student.getId(),
                student.getAdmissionNo(),
                student.getStudentCode(),
                student.getStudentName(),
                student.getStandard(),
                student.isUsesVan(),
                student.getGender(),
                student.getSiblingReference(),
                student.getBoardingPoint(),
                student.getClassFee(),
                student.getVanFee(),
                student.getTotalFee()
        );
    }
}
