package com.migration.dashboard.schoolclass;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/classes")
public class ClassMasterController {

    private final ClassMasterService classMasterService;

    public ClassMasterController(ClassMasterService classMasterService) {
        this.classMasterService = classMasterService;
    }

    @GetMapping
    public List<ClassMasterResponse> getClasses() {
        return classMasterService.getClasses();
    }

    @PostMapping
    public ClassMasterResponse createClass(@Valid @RequestBody ClassMasterRequest request) {
        return classMasterService.createClass(request);
    }
}
