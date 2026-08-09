package com.migration.dashboard.student;

import com.migration.dashboard.shared.MonthName;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class StudentChangeRequestService {

    private final StudentChangeRequestRepository changeRequestRepository;
    private final StudentRepository studentRepository;

    public StudentChangeRequestService(StudentChangeRequestRepository changeRequestRepository, StudentRepository studentRepository) {
        this.changeRequestRepository = changeRequestRepository;
        this.studentRepository = studentRepository;
    }

    public List<StudentChangeRequestResponse> getChangeRequests() {
        return changeRequestRepository.findAllByOrderByRequestedAtDescIdDesc().stream()
                .map(StudentChangeRequestResponse::from)
                .toList();
    }

    public StudentChangeRequestResponse createUpdateRequest(StudentChangeRequestCreateRequest request) {
        Student student = studentRepository.findById(request.studentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found"));

        if (studentRepository.existsByStudentCodeAndIdNot(request.studentCode().trim(), student.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student code already exists");
        }
        String admissionNo = request.admissionNo() == null ? "" : request.admissionNo().trim();
        if (!admissionNo.isBlank() && studentRepository.existsByAdmissionNoIgnoreCaseAndIdNot(admissionNo, student.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Admission number already exists");
        }

        StudentChangeRequestEntity entity = new StudentChangeRequestEntity();
        entity.setStudent(student);
        entity.setOperation(ChangeOperation.UPDATE);
        entity.setApprovalStatus(ChangeApprovalStatus.PENDING);
        mapRequest(entity, request);
        return StudentChangeRequestResponse.from(changeRequestRepository.save(entity));
    }

    public StudentChangeRequestResponse approve(Long id) {
        StudentChangeRequestEntity entity = getEntity(id);
        if (entity.getApprovalStatus() != ChangeApprovalStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending requests can be approved.");
        }

        Student student = entity.getStudent();
        if (student == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found for the change request.");
        }

        if (entity.getStudentCode() != null
                && studentRepository.existsByStudentCodeAndIdNot(entity.getStudentCode(), student.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot approve: student code " + entity.getStudentCode() + " was taken by another student since this request was submitted.");
        }
        if (entity.getAdmissionNo() != null && !entity.getAdmissionNo().isBlank()
                && studentRepository.existsByAdmissionNoIgnoreCaseAndIdNot(entity.getAdmissionNo(), student.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot approve: admission number " + entity.getAdmissionNo() + " was taken by another student since this request was submitted.");
        }

        applyToStudent(student, entity);
        studentRepository.save(student);

        entity.setApprovalStatus(ChangeApprovalStatus.APPROVED);
        entity.setReviewedAt(LocalDateTime.now());
        return StudentChangeRequestResponse.from(changeRequestRepository.save(entity));
    }

    public StudentChangeRequestResponse reject(Long id) {
        StudentChangeRequestEntity entity = getEntity(id);
        if (entity.getApprovalStatus() != ChangeApprovalStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending requests can be rejected.");
        }
        entity.setApprovalStatus(ChangeApprovalStatus.REJECTED);
        entity.setReviewedAt(LocalDateTime.now());
        return StudentChangeRequestResponse.from(changeRequestRepository.save(entity));
    }

    public void recordCreate(Student student, StudentRequest request) {
        StudentChangeRequestEntity entity = new StudentChangeRequestEntity();
        entity.setStudent(student);
        entity.setOperation(ChangeOperation.CREATE);
        entity.setApprovalStatus(ChangeApprovalStatus.APPROVED);
        entity.setReviewedAt(LocalDateTime.now());
        entity.setAdmissionNo(student.getAdmissionNo());
        entity.setStudentCode(student.getStudentCode());
        entity.setStudentName(student.getStudentName());
        entity.setStandard(student.getStandard());
        entity.setUsesVan(student.isUsesVan());
        entity.setVanDiscontinuedFromMonth(student.getVanDiscontinuedFromMonth());
        entity.setGender(student.getGender());
        entity.setSiblingReference(student.getSiblingReference());
        entity.setBoardingPoint(student.getBoardingPoint());
        entity.setParentName(student.getParentName());
        entity.setParentRelation(student.getParentRelation());
        entity.setParentMobile(student.getParentMobile());
        entity.setParentEmail(student.getParentEmail());
        entity.setClassFee(student.getClassFee());
        entity.setVanFee(student.getVanFee());
        entity.setTotalFee(student.getTotalFee());
        entity.setChangeRemark(request.changeRemark());
        entity.setEffectiveDate(request.effectiveDate());
        changeRequestRepository.save(entity);
    }

    private StudentChangeRequestEntity getEntity(Long id) {
        return changeRequestRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Change request not found"));
    }

    private void mapRequest(StudentChangeRequestEntity entity, StudentChangeRequestCreateRequest request) {
        entity.setAdmissionNo(blankToNull(request.admissionNo()));
        entity.setStudentCode(request.studentCode().trim());
        entity.setStudentName(request.studentName().trim());
        entity.setStandard(request.standard().trim());
        entity.setUsesVan(request.usesVan());
        entity.setVanDiscontinuedFromMonth(request.usesVan() ? normalizeMonthOrNull(request.vanDiscontinuedFromMonth()) : null);
        entity.setGender(blankToNull(request.gender()));
        entity.setSiblingReference(blankToNull(request.siblingReference()));
        entity.setBoardingPoint(blankToNull(request.boardingPoint()));
        entity.setParentName(blankToNull(request.parentName()));
        entity.setParentRelation(blankToNull(request.parentRelation()));
        entity.setParentMobile(blankToNull(request.parentMobile()));
        entity.setParentEmail(blankToNull(request.parentEmail()));
        entity.setClassFee(request.classFee());
        entity.setVanFee(request.vanFee());
        entity.setTotalFee(request.classFee().add(request.vanFee() == null ? BigDecimal.ZERO : request.vanFee()));
        entity.setChangeRemark(request.changeRemark().trim());
        entity.setEffectiveDate(request.effectiveDate());
    }

    private void applyToStudent(Student student, StudentChangeRequestEntity entity) {
        student.setAdmissionNo(entity.getAdmissionNo());
        student.setStudentCode(entity.getStudentCode());
        student.setStudentName(entity.getStudentName());
        student.setStandard(entity.getStandard());
        student.setUsesVan(entity.isUsesVan());
        student.setVanDiscontinuedFromMonth(entity.getVanDiscontinuedFromMonth());
        student.setGender(entity.getGender());
        student.setSiblingReference(entity.getSiblingReference());
        student.setBoardingPoint(entity.getBoardingPoint());
        student.setParentName(entity.getParentName());
        student.setParentRelation(entity.getParentRelation());
        student.setParentMobile(entity.getParentMobile());
        student.setParentEmail(entity.getParentEmail());
        student.setClassFee(entity.getClassFee());
        student.setVanFee(entity.getVanFee());
        student.setTotalFee(entity.getTotalFee());
        student.setLastChangeRemark(entity.getChangeRemark());
        student.setLastChangeEffectiveDate(entity.getEffectiveDate());
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String normalizeMonthOrNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return MonthName.normalize(value);
    }
}
