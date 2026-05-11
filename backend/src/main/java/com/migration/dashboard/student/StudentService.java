package com.migration.dashboard.student;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
public class StudentService {

    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public List<StudentResponse> getStudents() {
        return studentRepository.findAll().stream()
                .sorted(Comparator.comparing(Student::getStandard).thenComparing(Student::getStudentName))
                .map(StudentResponse::from)
                .toList();
    }

    public Student getStudentEntity(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found"));
    }

    public StudentResponse createStudent(StudentRequest request) {
        String code = request.studentCode().trim();
        if (studentRepository.existsByStudentCode(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student code already exists");
        }
        return StudentResponse.from(studentRepository.save(map(new Student(), request)));
    }

    public StudentResponse updateStudent(Long id, StudentRequest request) {
        if (studentRepository.existsByStudentCodeAndIdNot(request.studentCode().trim(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student code already exists");
        }
        Student student = getStudentEntity(id);
        return StudentResponse.from(studentRepository.save(map(student, request)));
    }

    public Student upsertImportedStudent(Student student) {
        Student target = studentRepository.findByStudentCode(student.getStudentCode()).orElseGet(Student::new);
        target.setAdmissionNo(student.getAdmissionNo());
        target.setStudentCode(student.getStudentCode());
        target.setStudentName(student.getStudentName());
        target.setStandard(student.getStandard());
        target.setUsesVan(student.isUsesVan());
        target.setGender(student.getGender());
        target.setSiblingReference(student.getSiblingReference());
        target.setBoardingPoint(student.getBoardingPoint());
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
        student.setGender(blankToNull(request.gender()));
        student.setSiblingReference(blankToNull(request.siblingReference()));
        student.setBoardingPoint(blankToNull(request.boardingPoint()));
        student.setClassFee(request.classFee());
        student.setVanFee(request.vanFee());
        student.setTotalFee(request.classFee().add(request.vanFee() == null ? BigDecimal.ZERO : request.vanFee()));
        return student;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
