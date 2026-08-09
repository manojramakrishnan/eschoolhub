package com.migration.dashboard.student;

import com.migration.dashboard.schoolclass.ClassMasterService;
import com.migration.dashboard.shared.MonthName;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final StudentChangeRequestService changeRequestService;
    private final ClassMasterService classMasterService;

    public StudentService(
            StudentRepository studentRepository,
            StudentChangeRequestService changeRequestService,
            ClassMasterService classMasterService
    ) {
        this.studentRepository = studentRepository;
        this.changeRequestService = changeRequestService;
        this.classMasterService = classMasterService;
    }

    public List<StudentResponse> getStudents() {
        List<String> orderedClasses = classMasterService.getOrderedActiveClassNames();
        List<Student> allStudents = studentRepository.findAll();
        java.util.Map<String, Long> familyGroupSizes = allStudents.stream()
                .filter(student -> student.getSiblingReference() != null && !student.getSiblingReference().isBlank())
                .collect(java.util.stream.Collectors.groupingBy(
                        student -> student.getSiblingReference().trim().toLowerCase(),
                        java.util.stream.Collectors.counting()
                ));
        return allStudents.stream()
                .sorted((left, right) -> {
                    int classComparison = compareClassNames(left.getStandard(), right.getStandard(), orderedClasses);
                    if (classComparison != 0) {
                        return classComparison;
                    }
                    return String.valueOf(left.getStudentName()).compareToIgnoreCase(String.valueOf(right.getStudentName()));
                })
                .map(student -> StudentResponse.from(student, siblingCountFor(student, familyGroupSizes)))
                .toList();
    }

    private int siblingCountFor(Student student, java.util.Map<String, Long> familyGroupSizes) {
        if (student.getSiblingReference() == null || student.getSiblingReference().isBlank()) {
            return 0;
        }
        long groupSize = familyGroupSizes.getOrDefault(student.getSiblingReference().trim().toLowerCase(), 1L);
        return (int) Math.max(0, groupSize - 1);
    }

    private int siblingCountFor(Student student) {
        if (student.getSiblingReference() == null || student.getSiblingReference().isBlank()) {
            return 0;
        }
        long groupSize = studentRepository.findBySiblingReferenceIgnoreCase(student.getSiblingReference().trim()).size();
        return (int) Math.max(0, groupSize - 1);
    }

    /**
     * Next sequential Student ID: one more than the highest purely-numeric
     * student code currently in use. Non-numeric legacy codes (if any) are
     * ignored for this calculation rather than breaking it, but never collide
     * with the suggested value since uniqueness is still enforced on save.
     */
    public String getNextStudentCode() {
        long maxNumericCode = studentRepository.findAll().stream()
                .map(Student::getStudentCode)
                .filter(code -> code != null && code.trim().matches("\\d+"))
                .mapToLong(code -> Long.parseLong(code.trim()))
                .max()
                .orElse(0L);
        return String.valueOf(maxNumericCode + 1);
    }

    public Student getStudentEntity(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found"));
    }

    public Optional<Student> findByStudentName(String studentName) {
        if (studentName == null || studentName.isBlank()) {
            return Optional.empty();
        }
        return studentRepository.findFirstByStudentNameIgnoreCase(studentName.trim());
    }

    public StudentResponse createStudent(StudentRequest request) {
        String code = request.studentCode().trim();
        if (studentRepository.existsByStudentCode(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student code already exists");
        }
        String admissionNo = request.admissionNo() == null ? "" : request.admissionNo().trim();
        if (!admissionNo.isBlank() && studentRepository.existsByAdmissionNoIgnoreCase(admissionNo)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Admission number already exists");
        }
        Student saved = studentRepository.save(map(new Student(), request));
        changeRequestService.recordCreate(saved, request);
        return StudentResponse.from(saved, siblingCountFor(saved));
    }

    public StudentResponse updateStudent(Long id, StudentRequest request) {
        if (studentRepository.existsByStudentCodeAndIdNot(request.studentCode().trim(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student code already exists");
        }
        String admissionNo = request.admissionNo() == null ? "" : request.admissionNo().trim();
        if (!admissionNo.isBlank() && studentRepository.existsByAdmissionNoIgnoreCaseAndIdNot(admissionNo, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Admission number already exists");
        }
        Student student = getStudentEntity(id);
        Student saved = studentRepository.save(map(student, request));
        return StudentResponse.from(saved, siblingCountFor(saved));
    }

    public Student upsertImportedStudent(Student student) {
        Student target = studentRepository.findByStudentCode(student.getStudentCode()).orElseGet(Student::new);
        target.setAdmissionNo(student.getAdmissionNo());
        target.setStudentCode(student.getStudentCode());
        target.setStudentName(student.getStudentName());
        target.setStandard(student.getStandard());
        target.setUsesVan(student.isUsesVan());
        target.setVanDiscontinuedFromMonth(normalizeMonthOrNull(student.getVanDiscontinuedFromMonth()));
        target.setGender(student.getGender());
        target.setSiblingReference(student.getSiblingReference());
        target.setBoardingPoint(student.getBoardingPoint());
        target.setParentName(student.getParentName());
        target.setParentRelation(student.getParentRelation());
        target.setParentMobile(student.getParentMobile());
        target.setParentEmail(student.getParentEmail());
        target.setClassFee(student.getClassFee());
        target.setVanFee(student.getVanFee());
        target.setTotalFee(student.getTotalFee());
        return studentRepository.save(target);
    }

    private Student map(Student student, StudentRequest request) {
        student.setAdmissionNo(blankToNull(request.admissionNo()));
        student.setStudentCode(request.studentCode().trim());
        student.setStudentName(request.studentName().trim());
        student.setStandard(request.standard().trim());
        student.setUsesVan(request.usesVan());
        student.setVanDiscontinuedFromMonth(request.usesVan() ? normalizeMonthOrNull(request.vanDiscontinuedFromMonth()) : null);
        student.setGender(blankToNull(request.gender()));
        student.setSiblingReference(blankToNull(request.siblingReference()));
        student.setBoardingPoint(blankToNull(request.boardingPoint()));
        student.setParentName(blankToNull(request.parentName()));
        student.setParentRelation(blankToNull(request.parentRelation()));
        student.setParentMobile(blankToNull(request.parentMobile()));
        student.setParentEmail(blankToNull(request.parentEmail()));
        student.setClassFee(request.classFee());
        student.setVanFee(request.vanFee());
        student.setTotalFee(request.classFee().add(request.vanFee() == null ? BigDecimal.ZERO : request.vanFee()));
        if (request.changeRemark() != null && !request.changeRemark().isBlank()) {
            student.setLastChangeRemark(request.changeRemark().trim());
        }
        if (request.effectiveDate() != null) {
            student.setLastChangeEffectiveDate(request.effectiveDate());
        }
        return student;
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

    private int compareClassNames(String left, String right, List<String> orderedClasses) {
        int leftIndex = orderedClasses.indexOf(left);
        int rightIndex = orderedClasses.indexOf(right);
        if (leftIndex >= 0 && rightIndex >= 0) {
            return leftIndex - rightIndex;
        }
        if (leftIndex >= 0) {
            return -1;
        }
        if (rightIndex >= 0) {
            return 1;
        }
        return String.valueOf(left).compareToIgnoreCase(String.valueOf(right));
    }
}
