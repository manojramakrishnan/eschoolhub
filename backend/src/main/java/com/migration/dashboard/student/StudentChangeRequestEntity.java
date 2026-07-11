package com.migration.dashboard.student;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "student_change_requests")
public class StudentChangeRequestEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "student_id")
    private Student student;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChangeOperation operation;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChangeApprovalStatus approvalStatus;

    private String admissionNo;

    @Column(nullable = false)
    private String studentCode;

    @Column(nullable = false)
    private String studentName;

    @Column(nullable = false)
    private String standard;

    @Column(nullable = false)
    private boolean usesVan;

    private String vanDiscontinuedFromMonth;

    private String gender;

    private String siblingReference;

    private String boardingPoint;

    private String parentName;

    private String parentRelation;

    private String parentMobile;

    private String parentEmail;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal classFee = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal vanFee = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalFee = BigDecimal.ZERO;

    @Column(length = 1000)
    private String changeRemark;

    private LocalDate effectiveDate;

    @Column(nullable = false)
    private LocalDateTime requestedAt;

    private LocalDateTime reviewedAt;

    @PrePersist
    void onCreate() {
        requestedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public ChangeOperation getOperation() {
        return operation;
    }

    public void setOperation(ChangeOperation operation) {
        this.operation = operation;
    }

    public ChangeApprovalStatus getApprovalStatus() {
        return approvalStatus;
    }

    public void setApprovalStatus(ChangeApprovalStatus approvalStatus) {
        this.approvalStatus = approvalStatus;
    }

    public String getAdmissionNo() {
        return admissionNo;
    }

    public void setAdmissionNo(String admissionNo) {
        this.admissionNo = admissionNo;
    }

    public String getStudentCode() {
        return studentCode;
    }

    public void setStudentCode(String studentCode) {
        this.studentCode = studentCode;
    }

    public String getStudentName() {
        return studentName;
    }

    public void setStudentName(String studentName) {
        this.studentName = studentName;
    }

    public String getStandard() {
        return standard;
    }

    public void setStandard(String standard) {
        this.standard = standard;
    }

    public boolean isUsesVan() {
        return usesVan;
    }

    public void setUsesVan(boolean usesVan) {
        this.usesVan = usesVan;
    }

    public String getVanDiscontinuedFromMonth() {
        return vanDiscontinuedFromMonth;
    }

    public void setVanDiscontinuedFromMonth(String vanDiscontinuedFromMonth) {
        this.vanDiscontinuedFromMonth = vanDiscontinuedFromMonth;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public String getSiblingReference() {
        return siblingReference;
    }

    public void setSiblingReference(String siblingReference) {
        this.siblingReference = siblingReference;
    }

    public String getBoardingPoint() {
        return boardingPoint;
    }

    public void setBoardingPoint(String boardingPoint) {
        this.boardingPoint = boardingPoint;
    }

    public String getParentName() {
        return parentName;
    }

    public void setParentName(String parentName) {
        this.parentName = parentName;
    }

    public String getParentRelation() {
        return parentRelation;
    }

    public void setParentRelation(String parentRelation) {
        this.parentRelation = parentRelation;
    }

    public String getParentMobile() {
        return parentMobile;
    }

    public void setParentMobile(String parentMobile) {
        this.parentMobile = parentMobile;
    }

    public String getParentEmail() {
        return parentEmail;
    }

    public void setParentEmail(String parentEmail) {
        this.parentEmail = parentEmail;
    }

    public BigDecimal getClassFee() {
        return classFee;
    }

    public void setClassFee(BigDecimal classFee) {
        this.classFee = classFee;
    }

    public BigDecimal getVanFee() {
        return vanFee;
    }

    public void setVanFee(BigDecimal vanFee) {
        this.vanFee = vanFee;
    }

    public BigDecimal getTotalFee() {
        return totalFee;
    }

    public void setTotalFee(BigDecimal totalFee) {
        this.totalFee = totalFee;
    }

    public String getChangeRemark() {
        return changeRemark;
    }

    public void setChangeRemark(String changeRemark) {
        this.changeRemark = changeRemark;
    }

    public LocalDate getEffectiveDate() {
        return effectiveDate;
    }

    public void setEffectiveDate(LocalDate effectiveDate) {
        this.effectiveDate = effectiveDate;
    }

    public LocalDateTime getRequestedAt() {
        return requestedAt;
    }

    public LocalDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(LocalDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }
}
