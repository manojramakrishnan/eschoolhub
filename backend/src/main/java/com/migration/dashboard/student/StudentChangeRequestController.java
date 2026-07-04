package com.migration.dashboard.student;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/student-change-requests")
public class StudentChangeRequestController {

    private final StudentChangeRequestService changeRequestService;

    public StudentChangeRequestController(StudentChangeRequestService changeRequestService) {
        this.changeRequestService = changeRequestService;
    }

    @GetMapping
    public List<StudentChangeRequestResponse> getChangeRequests() {
        return changeRequestService.getChangeRequests();
    }

    @PostMapping
    public StudentChangeRequestResponse create(@Valid @RequestBody StudentChangeRequestCreateRequest request) {
        return changeRequestService.createUpdateRequest(request);
    }

    @PostMapping("/{id}/approve")
    public StudentChangeRequestResponse approve(@PathVariable Long id) {
        return changeRequestService.approve(id);
    }

    @PostMapping("/{id}/reject")
    public StudentChangeRequestResponse reject(@PathVariable Long id) {
        return changeRequestService.reject(id);
    }
}
