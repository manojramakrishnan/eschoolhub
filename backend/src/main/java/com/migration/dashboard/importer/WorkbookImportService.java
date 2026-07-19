package com.migration.dashboard.importer;

import com.migration.dashboard.collection.FeeCollection;
import com.migration.dashboard.collection.FeeCollectionService;
import com.migration.dashboard.shared.MonthName;
import com.migration.dashboard.student.Student;
import com.migration.dashboard.student.StudentService;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DateUtil;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class WorkbookImportService {

    private static final DateTimeFormatter RECEIPT_NUMBER_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final StudentService studentService;
    private final FeeCollectionService feeCollectionService;

    public WorkbookImportService(StudentService studentService, FeeCollectionService feeCollectionService) {
        this.studentService = studentService;
        this.feeCollectionService = feeCollectionService;
    }

    @Transactional
    public WorkbookImportResponse importWorkbook(MultipartFile file) {
        List<String> warnings = new ArrayList<>();

        try (Workbook workbook = new XSSFWorkbook(file.getInputStream())) {
            Sheet studentSheet = workbook.getSheet("Student Fee Master");
            Sheet collectionSheet = workbook.getSheet("Fee collection File");

            if (studentSheet == null || collectionSheet == null) {
                throw new IllegalArgumentException("Workbook must include 'Student Fee Master' and 'Fee collection File' sheets.");
            }

            Map<String, Student> studentsByCode = importStudents(studentSheet);
            List<FeeCollection> collections = importCollections(collectionSheet, studentsByCode, warnings);
            feeCollectionService.replaceAll(collections);

            return new WorkbookImportResponse(studentsByCode.size(), collections.size(), warnings);
        } catch (IOException exception) {
            throw new IllegalArgumentException("Unable to read workbook file.", exception);
        }
    }

    private Map<String, Student> importStudents(Sheet sheet) {
        Map<String, Student> students = new HashMap<>();

        for (int rowIndex = 1; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
            Row row = sheet.getRow(rowIndex);
            if (row == null) {
                continue;
            }

            String studentCode = stringValue(row.getCell(1));
            if (studentCode.isBlank()) {
                continue;
            }

            Student student = new Student();
            student.setAdmissionNo(blankToNull(stringValue(row.getCell(0))));
            student.setStudentCode(studentCode.trim());
            student.setStudentName(stringValue(row.getCell(2)).trim());
            student.setStandard(stringValue(row.getCell(3)).trim());
            student.setUsesVan("yes".equalsIgnoreCase(stringValue(row.getCell(4)).trim()));
            student.setGender(blankToNull(stringValue(row.getCell(5))));
            student.setSiblingReference(blankToNull(stringValue(row.getCell(6))));
            student.setBoardingPoint(blankToNull(stringValue(row.getCell(7))));
            student.setClassFee(decimalValue(row.getCell(8)));
            student.setVanFee(decimalValue(row.getCell(9)));
            student.setTotalFee(decimalValue(row.getCell(10)));

            Student saved = studentService.upsertImportedStudent(student);
            students.put(saved.getStudentCode(), saved);
        }

        return students;
    }

    private List<FeeCollection> importCollections(Sheet sheet, Map<String, Student> studentsByCode, List<String> warnings) {
        List<FeeCollection> collections = new ArrayList<>();
        Set<String> usedReceiptNumbers = new HashSet<>();

        for (int rowIndex = 1; rowIndex <= sheet.getLastRowNum(); rowIndex++) {
            Row row = sheet.getRow(rowIndex);
            if (row == null) {
                continue;
            }

            String studentCode = stringValue(row.getCell(4));
            if (studentCode.isBlank()) {
                continue;
            }

            Student student = studentsByCode.get(studentCode.trim());
            if (student == null) {
                warnings.add("Skipped collection row " + (rowIndex + 1) + " because student " + studentCode + " was not found.");
                continue;
            }

            FeeCollection collection = new FeeCollection();
            collection.setReceiptNumber(resolveReceiptNumber(row.getCell(0), usedReceiptNumbers, rowIndex, warnings));
            collection.setStudent(student);
            collection.setAcademicYear(stringValue(row.getCell(1)));
            collection.setMonthPaid(MonthName.normalize(stringValue(row.getCell(2))));
            collection.setFeeMonth(stringValue(row.getCell(3)).trim());
            collection.setSiblingCount(integerValue(row.getCell(7)));
            collection.setDefaulterType(blankToNull(stringValue(row.getCell(8))));
            collection.setUsesVan("yes".equalsIgnoreCase(stringValue(row.getCell(9))));
            collection.setPaymentMode(blankToNull(stringValue(row.getCell(13))));
            collection.setVanFineDate(dateValue(row.getCell(14)));
            collection.setVanRemittedDate(dateValue(row.getCell(15)));
            collection.setVanDelayDays(integerValue(row.getCell(16)));
            collection.setVanFineAmount(decimalValue(row.getCell(17)));
            collection.setVanTotalToBePaid(decimalValue(row.getCell(18)));
            collection.setVanRemittedAmount(decimalValue(row.getCell(19)));
            collection.setVanBalanceToBePaid(decimalValue(row.getCell(20)));
            collection.setClassFineDate(dateValue(row.getCell(21)));
            collection.setClassRemittedDate(dateValue(row.getCell(22)));
            collection.setClassDelayDays(integerValue(row.getCell(23)));
            collection.setClassFineAmount(decimalValue(row.getCell(24)));
            collection.setClassTotalToBePaid(decimalValue(row.getCell(25)));
            collection.setClassRemittedAmount(decimalValue(row.getCell(26)));
            collection.setClassBalanceToBePaid(decimalValue(row.getCell(27)));
            collection.setCurrentYearCumulativePending(decimalValue(row.getCell(28)));
            collection.setOpeningBalancePreviousYear(decimalValue(row.getCell(29)));
            collection.setTotalPending(decimalValue(row.getCell(30)));
            collection.setPendingCurrentYearPaidAmount(decimalValue(row.getCell(31)));
            collection.setPendingCurrentYearPaidDate(dateValue(row.getCell(32)));
            collection.setPendingPreviousYearPaidAmount(decimalValue(row.getCell(33)));
            collection.setPendingPreviousYearPaidDate(dateValue(row.getCell(34)));
            collection.setTotalToBePaid(decimalValue(row.getCell(35)));
            collection.setTotalPaid(decimalValue(row.getCell(36)));
            collection.setReceiptEntryDate(dateValue(row.getCell(37)));
            collection.setCurrentYearPending(decimalValue(row.getCell(38)));
            collection.setPreviousYearPending(decimalValue(row.getCell(39)));
            collection.setAdvanceBalance(decimalValue(row.getCell(40)));
            collection.setRemarks(blankToNull(stringValue(row.getCell(41))));
            collection.setReconFirstTerm(decimalValueOrNull(row.getCell(42)));
            collection.setReconSecondTerm(decimalValueOrNull(row.getCell(43)));
            collection.setReconThirdTerm(decimalValueOrNull(row.getCell(44)));
            collection.setReconApril(decimalValueOrNull(row.getCell(45)));

            collections.add(collection);
        }

        return collections;
    }

    private String resolveReceiptNumber(Cell cell, Set<String> usedReceiptNumbers, int rowIndex, List<String> warnings) {
        String fromSheet = blankToNull(stringValue(cell));

        if (fromSheet != null) {
            if (usedReceiptNumbers.add(fromSheet)) {
                return fromSheet;
            }
            warnings.add("Row " + (rowIndex + 1) + ": receipt number '" + fromSheet
                    + "' is duplicated in the workbook; generated a new one instead.");
        }

        String generated;
        do {
            generated = generateReceiptNumber();
        } while (!usedReceiptNumbers.add(generated));
        return generated;
    }

    private String generateReceiptNumber() {
        return "SEMS-IMPORT-" + LocalDateTime.now().format(RECEIPT_NUMBER_FORMAT)
                + "-" + ThreadLocalRandom.current().nextInt(1000, 9999);
    }

    private String stringValue(Cell cell) {
        if (cell == null) {
            return "";
        }
        return switch (resolvedCellType(cell)) {
            case STRING -> safeStringCellValue(cell);
            case NUMERIC -> {
                if (isDateFormatted(cell)) {
                    LocalDate date = safeDateCellValue(cell);
                    yield date == null ? "" : date.toString();
                }
                yield numericTextValue(cell);
            }
            case BOOLEAN -> safeBooleanCellValue(cell);
            case ERROR -> "";
            default -> "";
        };
    }

    private BigDecimal decimalValue(Cell cell) {
        BigDecimal value = decimalValueOrNull(cell);
        return value == null ? BigDecimal.ZERO : value;
    }

    private BigDecimal decimalValueOrNull(Cell cell) {
        Double numericValue = numericCellValue(cell);
        if (numericValue != null) {
            return BigDecimal.valueOf(numericValue);
        }

        String value = stringValue(cell).trim();
        if (value.isBlank()) {
            return null;
        }
        try {
            return new BigDecimal(value);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }

    private Integer integerValue(Cell cell) {
        BigDecimal value = decimalValueOrNull(cell);
        return value == null ? null : value.intValue();
    }

    private LocalDate dateValue(Cell cell) {
        if (cell == null) {
            return null;
        }

        if (resolvedCellType(cell) == CellType.NUMERIC) {
            if (isDateFormatted(cell)) {
                return safeDateCellValue(cell);
            }
            Double raw = numericCellValue(cell);
            if (raw == null) {
                return null;
            }
            if (raw > 1000) {
                return DateUtil.getJavaDate(raw).toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
            }
        }
        String value = stringValue(cell).trim();
        if (value.isBlank()) {
            return null;
        }
        String normalized = value.replace('/', '-');
        String[] parts = normalized.split("-");
        if (parts.length == 3) {
            try {
                int first = Integer.parseInt(parts[0]);
                int second = Integer.parseInt(parts[1]);
                int third = Integer.parseInt(parts[2]);
                if (parts[0].length() == 4) {
                    return LocalDate.of(first, second, third);
                }
                return LocalDate.of(third, second, first);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private String stripTrailingZero(String value) {
        return value.endsWith(".0") ? value.substring(0, value.length() - 2) : value;
    }

    private String numericTextValue(Cell cell) {
        Double value = numericCellValue(cell);
        if (value == null) {
            return "";
        }
        return stripTrailingZero(BigDecimal.valueOf(value).toPlainString());
    }

    private Double numericCellValue(Cell cell) {
        if (cell == null) {
            return null;
        }
        if (resolvedCellType(cell) != CellType.NUMERIC) {
            return null;
        }
        try {
            return cell.getNumericCellValue();
        } catch (RuntimeException | StackOverflowError ignored) {
            return null;
        }
    }

    private CellType resolvedCellType(Cell cell) {
        if (cell == null) {
            return CellType.BLANK;
        }
        try {
            CellType type = cell.getCellType();
            return type == CellType.FORMULA ? cell.getCachedFormulaResultType() : type;
        } catch (RuntimeException | StackOverflowError ignored) {
            return CellType.BLANK;
        }
    }

    private boolean isDateFormatted(Cell cell) {
        try {
            return DateUtil.isCellDateFormatted(cell);
        } catch (RuntimeException | StackOverflowError ignored) {
            return false;
        }
    }

    private LocalDate safeDateCellValue(Cell cell) {
        try {
            return cell.getDateCellValue().toInstant().atZone(ZoneId.systemDefault()).toLocalDate();
        } catch (RuntimeException | StackOverflowError ignored) {
            return null;
        }
    }

    private String safeStringCellValue(Cell cell) {
        try {
            return cell.getRichStringCellValue().getString();
        } catch (RuntimeException | StackOverflowError ignored) {
            return "";
        }
    }

    private String safeBooleanCellValue(Cell cell) {
        try {
            return Boolean.toString(cell.getBooleanCellValue());
        } catch (RuntimeException | StackOverflowError ignored) {
            return "";
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
