package com.migration.dashboard.shared;

import java.time.LocalDate;

public final class AcademicYearUtil {

    private AcademicYearUtil() {
    }

    public static String fromDate(LocalDate date) {
        int startYear = date.getMonthValue() >= 6 ? date.getYear() : date.getYear() - 1;
        int endYear = (startYear + 1) % 100;
        return startYear + "-" + String.format("%02d", endYear);
    }
}
