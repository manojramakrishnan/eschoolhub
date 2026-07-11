package com.migration.dashboard.schoolclass;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ClassMasterService {

    private static final List<String> DEFAULT_CLASSES = List.of("Play", "LKG", "UKG", "I", "II", "III", "IV", "V", "VI", "VII");

    private final ClassMasterRepository repository;

    public ClassMasterService(ClassMasterRepository repository) {
        this.repository = repository;
    }

    public List<ClassMasterResponse> getClasses() {
        return repository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .map(ClassMasterResponse::from)
                .toList();
    }

    public List<String> getOrderedActiveClassNames() {
        return repository.findAllByOrderByDisplayOrderAscNameAsc().stream()
                .filter(ClassMaster::isActive)
                .map(ClassMaster::getName)
                .toList();
    }

    public ClassMasterResponse createClass(ClassMasterRequest request) {
        String normalizedName = request.name().trim();
        if (repository.existsByNameIgnoreCase(normalizedName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Class already exists");
        }

        ClassMaster item = new ClassMaster();
        item.setName(normalizedName);
        item.setDisplayOrder(request.displayOrder());
        item.setActive(Boolean.TRUE.equals(request.active()));
        return ClassMasterResponse.from(repository.save(item));
    }

    public void ensureDefaults() {
        for (int index = 0; index < DEFAULT_CLASSES.size(); index += 1) {
            String className = DEFAULT_CLASSES.get(index);
            ClassMaster item = repository.findByNameIgnoreCase(className).orElseGet(ClassMaster::new);
            item.setName(className);
            item.setDisplayOrder(index + 1);
            item.setActive(true);
            repository.save(item);
        }
    }
}
