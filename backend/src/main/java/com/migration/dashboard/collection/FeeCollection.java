package com.migration.dashboard.collection;

import com.migration.dashboard.student.Student;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "fee_collections")
public class FeeCollection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String receiptNumber;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @Column(nullable = false)
    private String academicYear;

    @Column(nullable = false)
    private String monthPaid;

    @Column(nullable = false)
    private String feeMonth;

    @Column(nullable = false)
    private String paymentTenure = "MONTHLY";

    @Column(length = 2000)
    private String coveredMonths;

    private Integer siblingCount;

    private String defaulterType;

    @Column(nullable = false)
    private boolean usesVan;

    private String paymentMode;

    private String collectedBy;

    private LocalDate vanFineDate;

    private LocalDate vanRemittedDate;

    private Integer vanDelayDays;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal vanFineAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal vanTotalToBePaid = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal vanRemittedAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal vanDiscountAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal vanBalanceToBePaid = BigDecimal.ZERO;

    private LocalDate classFineDate;

    private LocalDate classRemittedDate;

    private Integer classDelayDays;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal classFineAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal classTotalToBePaid = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal classRemittedAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal classDiscountAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal classBalanceToBePaid = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal currentYearCumulativePending = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal openingBalancePreviousYear = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalPending = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal pendingCurrentYearPaidAmount = BigDecimal.ZERO;

    private LocalDate pendingCurrentYearPaidDate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal pendingPreviousYearPaidAmount = BigDecimal.ZERO;

    private LocalDate pendingPreviousYearPaidDate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalToBePaid = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalPaid = BigDecimal.ZERO;

    // The date the parent actually paid this fee. Distinct from
    // receiptEntryDate below, which is when the office entered/issued the
    // receipt in the system (these can differ, e.g. a receipt entered a day
    // after cash was handed over).
    private LocalDate paymentDate;

    private LocalDate receiptEntryDate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal currentYearPending = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal previousYearPending = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal advanceBalance = BigDecimal.ZERO;

    @Column(length = 1000)
    private String remarks;

    @Column(length = 1000)
    private String discountRemarks;

    @Column(nullable = false)
    private Integer receiptPrintCount = 0;

    private LocalDateTime lastReceiptPrintedAt;

    @Column(nullable = false)
    private boolean receiptVoided;

    @Column(length = 1000)
    private String voidReason;

    private LocalDateTime receiptVoidedAt;

    @Column(precision = 12, scale = 2)
    private BigDecimal reconFirstTerm;

    @Column(precision = 12, scale = 2)
    private BigDecimal reconSecondTerm;

    @Column(precision = 12, scale = 2)
    private BigDecimal reconThirdTerm;

    @Column(precision = 12, scale = 2)
    private BigDecimal reconApril;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getReceiptNumber() {
        return receiptNumber;
    }

    public void setReceiptNumber(String receiptNumber) {
        this.receiptNumber = receiptNumber;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public String getAcademicYear() {
        return academicYear;
    }

    public void setAcademicYear(String academicYear) {
        this.academicYear = academicYear;
    }

    public String getMonthPaid() {
        return monthPaid;
    }

    public void setMonthPaid(String monthPaid) {
        this.monthPaid = monthPaid;
    }

    public String getFeeMonth() {
        return feeMonth;
    }

    public void setFeeMonth(String feeMonth) {
        this.feeMonth = feeMonth;
    }

    public String getPaymentTenure() {
        return paymentTenure;
    }

    public void setPaymentTenure(String paymentTenure) {
        this.paymentTenure = paymentTenure;
    }

    public String getCoveredMonths() {
        return coveredMonths;
    }

    public void setCoveredMonths(String coveredMonths) {
        this.coveredMonths = coveredMonths;
    }

    public Integer getSiblingCount() {
        return siblingCount;
    }

    public void setSiblingCount(Integer siblingCount) {
        this.siblingCount = siblingCount;
    }

    public String getDefaulterType() {
        return defaulterType;
    }

    public void setDefaulterType(String defaulterType) {
        this.defaulterType = defaulterType;
    }

    public boolean isUsesVan() {
        return usesVan;
    }

    public void setUsesVan(boolean usesVan) {
        this.usesVan = usesVan;
    }

    public String getPaymentMode() {
        return paymentMode;
    }

    public void setPaymentMode(String paymentMode) {
        this.paymentMode = paymentMode;
    }

    public String getCollectedBy() {
        return collectedBy;
    }

    public void setCollectedBy(String collectedBy) {
        this.collectedBy = collectedBy;
    }

    public LocalDate getVanFineDate() {
        return vanFineDate;
    }

    public void setVanFineDate(LocalDate vanFineDate) {
        this.vanFineDate = vanFineDate;
    }

    public LocalDate getVanRemittedDate() {
        return vanRemittedDate;
    }

    public void setVanRemittedDate(LocalDate vanRemittedDate) {
        this.vanRemittedDate = vanRemittedDate;
    }

    public Integer getVanDelayDays() {
        return vanDelayDays;
    }

    public void setVanDelayDays(Integer vanDelayDays) {
        this.vanDelayDays = vanDelayDays;
    }

    public BigDecimal getVanFineAmount() {
        return vanFineAmount;
    }

    public void setVanFineAmount(BigDecimal vanFineAmount) {
        this.vanFineAmount = vanFineAmount;
    }

    public BigDecimal getVanTotalToBePaid() {
        return vanTotalToBePaid;
    }

    public void setVanTotalToBePaid(BigDecimal vanTotalToBePaid) {
        this.vanTotalToBePaid = vanTotalToBePaid;
    }

    public BigDecimal getVanRemittedAmount() {
        return vanRemittedAmount;
    }

    public void setVanRemittedAmount(BigDecimal vanRemittedAmount) {
        this.vanRemittedAmount = vanRemittedAmount;
    }

    public BigDecimal getVanDiscountAmount() {
        return vanDiscountAmount;
    }

    public void setVanDiscountAmount(BigDecimal vanDiscountAmount) {
        this.vanDiscountAmount = vanDiscountAmount;
    }

    public BigDecimal getVanBalanceToBePaid() {
        return vanBalanceToBePaid;
    }

    public void setVanBalanceToBePaid(BigDecimal vanBalanceToBePaid) {
        this.vanBalanceToBePaid = vanBalanceToBePaid;
    }

    public LocalDate getClassFineDate() {
        return classFineDate;
    }

    public void setClassFineDate(LocalDate classFineDate) {
        this.classFineDate = classFineDate;
    }

    public LocalDate getClassRemittedDate() {
        return classRemittedDate;
    }

    public void setClassRemittedDate(LocalDate classRemittedDate) {
        this.classRemittedDate = classRemittedDate;
    }

    public Integer getClassDelayDays() {
        return classDelayDays;
    }

    public void setClassDelayDays(Integer classDelayDays) {
        this.classDelayDays = classDelayDays;
    }

    public BigDecimal getClassFineAmount() {
        return classFineAmount;
    }

    public void setClassFineAmount(BigDecimal classFineAmount) {
        this.classFineAmount = classFineAmount;
    }

    public BigDecimal getClassTotalToBePaid() {
        return classTotalToBePaid;
    }

    public void setClassTotalToBePaid(BigDecimal classTotalToBePaid) {
        this.classTotalToBePaid = classTotalToBePaid;
    }

    public BigDecimal getClassRemittedAmount() {
        return classRemittedAmount;
    }

    public void setClassRemittedAmount(BigDecimal classRemittedAmount) {
        this.classRemittedAmount = classRemittedAmount;
    }

    public BigDecimal getClassDiscountAmount() {
        return classDiscountAmount;
    }

    public void setClassDiscountAmount(BigDecimal classDiscountAmount) {
        this.classDiscountAmount = classDiscountAmount;
    }

    public BigDecimal getClassBalanceToBePaid() {
        return classBalanceToBePaid;
    }

    public void setClassBalanceToBePaid(BigDecimal classBalanceToBePaid) {
        this.classBalanceToBePaid = classBalanceToBePaid;
    }

    public BigDecimal getCurrentYearCumulativePending() {
        return currentYearCumulativePending;
    }

    public void setCurrentYearCumulativePending(BigDecimal currentYearCumulativePending) {
        this.currentYearCumulativePending = currentYearCumulativePending;
    }

    public BigDecimal getOpeningBalancePreviousYear() {
        return openingBalancePreviousYear;
    }

    public void setOpeningBalancePreviousYear(BigDecimal openingBalancePreviousYear) {
        this.openingBalancePreviousYear = openingBalancePreviousYear;
    }

    public BigDecimal getTotalPending() {
        return totalPending;
    }

    public void setTotalPending(BigDecimal totalPending) {
        this.totalPending = totalPending;
    }

    public BigDecimal getPendingCurrentYearPaidAmount() {
        return pendingCurrentYearPaidAmount;
    }

    public void setPendingCurrentYearPaidAmount(BigDecimal pendingCurrentYearPaidAmount) {
        this.pendingCurrentYearPaidAmount = pendingCurrentYearPaidAmount;
    }

    public LocalDate getPendingCurrentYearPaidDate() {
        return pendingCurrentYearPaidDate;
    }

    public void setPendingCurrentYearPaidDate(LocalDate pendingCurrentYearPaidDate) {
        this.pendingCurrentYearPaidDate = pendingCurrentYearPaidDate;
    }

    public BigDecimal getPendingPreviousYearPaidAmount() {
        return pendingPreviousYearPaidAmount;
    }

    public void setPendingPreviousYearPaidAmount(BigDecimal pendingPreviousYearPaidAmount) {
        this.pendingPreviousYearPaidAmount = pendingPreviousYearPaidAmount;
    }

    public LocalDate getPendingPreviousYearPaidDate() {
        return pendingPreviousYearPaidDate;
    }

    public void setPendingPreviousYearPaidDate(LocalDate pendingPreviousYearPaidDate) {
        this.pendingPreviousYearPaidDate = pendingPreviousYearPaidDate;
    }

    public BigDecimal getTotalToBePaid() {
        return totalToBePaid;
    }

    public void setTotalToBePaid(BigDecimal totalToBePaid) {
        this.totalToBePaid = totalToBePaid;
    }

    public BigDecimal getTotalPaid() {
        return totalPaid;
    }

    public void setTotalPaid(BigDecimal totalPaid) {
        this.totalPaid = totalPaid;
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }

    public LocalDate getReceiptEntryDate() {
        return receiptEntryDate;
    }

    public void setReceiptEntryDate(LocalDate receiptEntryDate) {
        this.receiptEntryDate = receiptEntryDate;
    }

    public BigDecimal getCurrentYearPending() {
        return currentYearPending;
    }

    public void setCurrentYearPending(BigDecimal currentYearPending) {
        this.currentYearPending = currentYearPending;
    }

    public BigDecimal getPreviousYearPending() {
        return previousYearPending;
    }

    public void setPreviousYearPending(BigDecimal previousYearPending) {
        this.previousYearPending = previousYearPending;
    }

    public BigDecimal getAdvanceBalance() {
        return advanceBalance;
    }

    public void setAdvanceBalance(BigDecimal advanceBalance) {
        this.advanceBalance = advanceBalance;
    }

    public String getRemarks() {
        return remarks;
    }

    public void setRemarks(String remarks) {
        this.remarks = remarks;
    }

    public String getDiscountRemarks() {
        return discountRemarks;
    }

    public void setDiscountRemarks(String discountRemarks) {
        this.discountRemarks = discountRemarks;
    }

    public Integer getReceiptPrintCount() {
        return receiptPrintCount;
    }

    public void setReceiptPrintCount(Integer receiptPrintCount) {
        this.receiptPrintCount = receiptPrintCount;
    }

    public LocalDateTime getLastReceiptPrintedAt() {
        return lastReceiptPrintedAt;
    }

    public void setLastReceiptPrintedAt(LocalDateTime lastReceiptPrintedAt) {
        this.lastReceiptPrintedAt = lastReceiptPrintedAt;
    }

    public boolean isReceiptVoided() {
        return receiptVoided;
    }

    public void setReceiptVoided(boolean receiptVoided) {
        this.receiptVoided = receiptVoided;
    }

    public String getVoidReason() {
        return voidReason;
    }

    public void setVoidReason(String voidReason) {
        this.voidReason = voidReason;
    }

    public LocalDateTime getReceiptVoidedAt() {
        return receiptVoidedAt;
    }

    public void setReceiptVoidedAt(LocalDateTime receiptVoidedAt) {
        this.receiptVoidedAt = receiptVoidedAt;
    }

    public BigDecimal getReconFirstTerm() {
        return reconFirstTerm;
    }

    public void setReconFirstTerm(BigDecimal reconFirstTerm) {
        this.reconFirstTerm = reconFirstTerm;
    }

    public BigDecimal getReconSecondTerm() {
        return reconSecondTerm;
    }

    public void setReconSecondTerm(BigDecimal reconSecondTerm) {
        this.reconSecondTerm = reconSecondTerm;
    }

    public BigDecimal getReconThirdTerm() {
        return reconThirdTerm;
    }

    public void setReconThirdTerm(BigDecimal reconThirdTerm) {
        this.reconThirdTerm = reconThirdTerm;
    }

    public BigDecimal getReconApril() {
        return reconApril;
    }

    public void setReconApril(BigDecimal reconApril) {
        this.reconApril = reconApril;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
