package com.migration.dashboard.shared;

import java.time.Month;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class MonthName {

    public static final List<String> ACADEMIC_MONTHS = List.of(
            "June", "July", "August", "September", "October", "November",
            "December", "January", "February", "March", "April", "May"
    );

    private MonthName() {
    }

    public static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }

        String trimmed = value.trim();
        return Arrays.stream(Month.values())
                .filter(month -> month.getDisplayName(TextStyle.FULL, Locale.ENGLISH).equalsIgnoreCase(trimmed)
                        || month.getDisplayName(TextStyle.SHORT, Locale.ENGLISH).equalsIgnoreCase(trimmed))
                .findFirst()
                .map(month -> month.getDisplayName(TextStyle.FULL, Locale.ENGLISH))
                .orElseGet(() -> Character.toUpperCase(trimmed.charAt(0)) + trimmed.substring(1).toLowerCase(Locale.ENGLISH));
    }

    public static int academicOrder(String value) {
        String normalized = normalize(value);
        int index = ACADEMIC_MONTHS.indexOf(normalized);
        return index >= 0 ? index : Integer.MAX_VALUE;
    }

    public static List<String> sequenceFrom(String startMonth, int count) {
        String normalizedStart = normalize(startMonth);
        int startIndex = ACADEMIC_MONTHS.indexOf(normalizedStart);
        if (startIndex < 0 || count <= 0) {
            return List.of();
        }

        List<String> result = new ArrayList<>();
        for (int index = 0; index < count; index += 1) {
            result.add(ACADEMIC_MONTHS.get((startIndex + index) % ACADEMIC_MONTHS.size()));
        }
        return result;
    }

    public static List<String> normalizeDistinct(List<String> values) {
        if (values == null || values.isEmpty()) {
            return List.of();
        }

        Set<String> ordered = new LinkedHashSet<>();
        values.stream()
                .map(MonthName::normalize)
                .filter(value -> !value.isBlank())
                .sorted((left, right) -> academicOrder(left) - academicOrder(right))
                .forEach(ordered::add);
        return new ArrayList<>(ordered);
    }
}
