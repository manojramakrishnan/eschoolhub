package com.migration.dashboard.schoolclass;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class ClassMasterInitializer implements CommandLineRunner {

    private final ClassMasterService classMasterService;

    public ClassMasterInitializer(ClassMasterService classMasterService) {
        this.classMasterService = classMasterService;
    }

    @Override
    public void run(String... args) {
        classMasterService.ensureDefaults();
    }
}
