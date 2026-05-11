package com.migration.dashboard.importer;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/import")
public class WorkbookImportController {

    private final WorkbookImportService workbookImportService;

    public WorkbookImportController(WorkbookImportService workbookImportService) {
        this.workbookImportService = workbookImportService;
    }

    @PostMapping(path = "/workbook", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public WorkbookImportResponse importWorkbook(@RequestPart("file") MultipartFile file) {
        return workbookImportService.importWorkbook(file);
    }
}
