package com.migration.dashboard.importer;

import java.util.List;

public record WorkbookImportResponse(
        int importedStudents,
        int importedCollections,
        List<String> warnings
) {
}
