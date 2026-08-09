import { useEffect, useMemo, useRef, useState } from "react";
import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const LOGIN_API = "/api/auth/login";
const DASHBOARD_API = "/api/dashboard";
const CLASSES_API = "/api/classes";
const STUDENTS_API = "/api/students";
const STUDENT_CHANGE_REQUESTS_API = "/api/student-change-requests";
const COLLECTIONS_API = "/api/collections";
const IMPORT_API = "/api/import/workbook";
const PARENT_DASHBOARD_API = "/api/parent/dashboard";
const SCHOOL_RECEIPT_HEADER = {
  name: "SEMS",
  address: "Sadanathil Campus, Kerala",
  contact: "Phone: +91 00000 00000 | Email: office@sems.school"
};

const roleOptions = [
  { id: "ADMIN", label: "Admin Portal", badge: "Operations Suite" },
  { id: "PARENT", label: "Parent Portal", badge: "Family Access" }
];

const adminTabs = [
  { id: "dashboard", label: "Dashboard View", caption: "Synopsis and status" },
  { id: "cumulative", label: "Cumulative View", caption: "Paid and pending rollups" },
  { id: "master", label: "Master", caption: "Classes, students, and parents" },
  { id: "student-info", label: "Student Information", caption: "Full student directory" },
  { id: "students", label: "Student Fee Information", caption: "Fee master overview" },
  { id: "collections", label: "Fee Collection Information", caption: "Entry and register" },
  { id: "bulk-upload", label: "Bulk File Upload", caption: "Workbook import" }
];

const monthOptions = [
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "January",
  "February",
  "March",
  "April",
  "May"
];
const paymentModeOptions = ["Office", "Online"];
const paymentTenureOptions = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "HALF_YEARLY", label: "Half-Yearly" },
  { value: "YEARLY", label: "Yearly" },
  { value: "CUSTOM", label: "Custom Months" }
];

const defaultClassOrder = ["Play", "LKG", "UKG", "I", "II", "III", "IV", "V", "VI", "VII"];
const pageSizeOptions = [10, 20, 50, 100];
const emblemPath = "/school-emblem.png";

const initialLoginForm = {
  role: "ADMIN",
  email: "",
  password: ""
};

function createInitialStudentForm() {
  return {
    admissionNo: "",
    studentCode: "",
    studentName: "",
    standard: "",
    usesVan: false,
    vanDiscontinuedFromMonth: "",
    gender: "",
    siblingReference: "",
    boardingPoint: "",
    parentName: "",
    parentRelation: "",
    parentMobile: "",
    parentEmail: "",
    changeRemark: "",
    effectiveDate: todayString(),
    classFee: "",
    vanFee: ""
  };
}

function createInitialCollectionForm(collectedBy = "") {
  return {
    studentId: "",
    academicYear: currentAcademicYear(),
    monthPaid: "June",
    feeMonth: "June",
    paymentTenure: "MONTHLY",
    coveredMonths: [],
    siblingCount: 0,
    defaulterType: "",
    paymentMode: "Office",
    collectedBy,
    vanRemittedDate: "",
    vanRemittedAmount: "0",
    vanDiscountAmount: "0",
    classRemittedDate: "",
    classRemittedAmount: "0",
    classDiscountAmount: "0",
    openingBalancePreviousYear: "0",
    pendingCurrentYearPaidAmount: "0",
    pendingCurrentYearPaidDate: "",
    pendingPreviousYearPaidAmount: "0",
    pendingPreviousYearPaidDate: "",
    paymentDate: "",
    receiptEntryDate: "",
    discountRemarks: "",
    remarks: "",
    reconFirstTerm: "",
    reconSecondTerm: "",
    reconThirdTerm: "",
    reconApril: ""
  };
}

function createInitialClassForm() {
  return {
    name: "",
    displayOrder: "",
    active: true
  };
}

function academicYearOptions(today = new Date()) {
  const current = currentAcademicYear(today);
  const [startText] = current.split("-");
  const currentStart = Number(startText);
  return [currentStart - 1, currentStart, currentStart + 1].map((startYear) => {
    const endYearShort = String(startYear + 1).slice(-2);
    return `${startYear}-${endYearShort}`;
  });
}

const experienceCards = [
  {
    title: "Admin login with real workflow",
    description: "Admins land directly into the SEMS workspace with dashboard, cumulative view, master setup, fee master, collections, and upload."
  },
  {
    title: "Modernized without changing rules",
    description: "The fee logic, forms, and backend calculations remain intact while the interface gets a cleaner contemporary treatment."
  },
  {
    title: "Ready for PostgreSQL and Docker",
    description: "The app still targets your Spring Boot, React, and PostgreSQL stack so it stays aligned with the deployment path."
  }
];

function App() {
  const [form, setForm] = useState(initialLoginForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [session, setSession] = useState(null);
  const [screen, setScreen] = useState("login");

  const handleChange = ({ target }) => {
    setForm((current) => ({
      ...current,
      [target.name]: target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(LOGIN_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || "Login failed.");
      }

      const resolvedRole = typeof payload.role === "string" && payload.role ? payload.role : form.role;
      const nextSession = {
        ...payload,
        role: resolvedRole,
        displayName: payload.displayName || form.email,
        summary: payload.summary || "",
        email: form.email
      };

      setSession(nextSession);
      setScreen(resolvedRole === "ADMIN" ? "admin" : "parent");
      setMessage(`Signed in as ${nextSession.displayName}.`);
    } catch (submitError) {
      setSession(null);
      setScreen("login");
      setError(submitError.message || "Login failed.");
    } finally {
      setBusy(false);
    }
  };

  if (screen === "admin" && session) {
    return <AdminWorkspace session={session} onLogout={() => {
      setSession(null);
      setScreen("login");
    }} />;
  }

  if (screen === "parent" && session) {
    return <ParentWorkspace session={session} onLogout={() => {
      setSession(null);
      setScreen("login");
    }} />;
  }

  const activeRole = roleOptions.find((role) => role.id === form.role);
  return (
    <div className="shell">
      <div className="aurora-bg aurora-one" />
      <div className="aurora-bg aurora-two" />

      <main className="page">
        <section className="hero-panel">
          <div className="hero-copy">
            <p className="eyebrow">School management system</p>
            <img className="school-emblem" src="/school-emblem.png" alt="School emblem" />
            <p className="lead">
              Sign in as an administrator to open the SEMS workspace in a more polished interface,
              or use the parent portal preview for family-facing access.
            </p>

            <div className="hero-metrics">
              <MetricTile label="Admin tabs restored" value="06" />
              <MetricTile label="Portals" value="02" />
              <MetricTile label="Stack" value="Spring + React" />
            </div>

            <div className="experience-grid">
              {experienceCards.map((card) => (
                <article key={card.title} className="experience-card">
                  <h2>{card.title}</h2>
                  <p>{card.description}</p>
                </article>
              ))}
            </div>
          </div>

          <aside className="login-panel">
            <div className="panel-head">
              <span className="chip">Secure access</span>
              <h2>{activeRole?.label}</h2>
              <p>Use the admin login to access the full school fee dashboard and the parent login for a focused portal preview.</p>
            </div>

            <div className="role-switch">
              {roleOptions.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  className={role.id === form.role ? "role-pill active" : "role-pill"}
                  onClick={() => setForm((current) => ({ ...current, role: role.id }))}
                >
                  <span>{role.label}</span>
                  <small>{role.badge}</small>
                </button>
              ))}
            </div>

            <form className="login-form" onSubmit={handleSubmit}>
              <label>
                Role
                <select name="role" value={form.role} onChange={handleChange}>
                  {roleOptions.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Username
                <input
                  type="text"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder={form.role === "ADMIN" ? "Enter admin username" : "Enter parent username"}
                  autoComplete="username"
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
              </label>

              <button className="primary-button" type="submit" disabled={busy}>
                {busy ? "Signing in..." : "Enter workspace"}
              </button>
            </form>

            {message ? <p className="status success">{message}</p> : null}
            {error ? <p className="status error">{error}</p> : null}
          </aside>
        </section>
      </main>
    </div>
  );
}

function AdminWorkspace({ session, onLogout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [masterSection, setMasterSection] = useState("student");
  const [collectionSection, setCollectionSection] = useState("entry");
  const [showClassDetails, setShowClassDetails] = useState(false);
  const [showVanDetails, setShowVanDetails] = useState(false);
  const [showPendingDetails, setShowPendingDetails] = useState(false);
  const [dashboard, setDashboard] = useState({
    totalStudents: 0,
    totalCollections: 0,
    totalCollected: 0,
    totalOutstanding: 0,
    classSummaries: [],
    monthSummaries: [],
    pendingStatuses: [],
    activeAcademicYear: "",
    cumulativeMonths: [],
    classCombinedStatuses: [],
    classCumulativeStatuses: [],
    oldPendingTrend: [],
    vanCombinedStatuses: [],
    vanCumulativeStatuses: []
  });
  const [students, setStudents] = useState([]);
  const [studentChangeRequests, setStudentChangeRequests] = useState([]);
  const [classes, setClasses] = useState([]);
  const [collections, setCollections] = useState([]);
  const [studentForm, setStudentForm] = useState(createInitialStudentForm);
  const [classForm, setClassForm] = useState(createInitialClassForm);
  const [parentForm, setParentForm] = useState({
    studentId: "",
    parentName: "",
    parentRelation: "",
    parentMobile: "",
    parentEmail: ""
  });
  const [collectionForm, setCollectionForm] = useState(() => createInitialCollectionForm(session.displayName || session.email || ""));
  const [reconciliationForm, setReconciliationForm] = useState({
    studentId: ""
  });
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [nextStudentCodeLoading, setNextStudentCodeLoading] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [monthlyPaidPage, setMonthlyPaidPage] = useState(1);
  const [monthlyPaidPageSize, setMonthlyPaidPageSize] = useState(10);
  const [feeStatusPage, setFeeStatusPage] = useState(1);
  const [feeStatusPageSize, setFeeStatusPageSize] = useState(10);
  const [feeStatusClassFilter, setFeeStatusClassFilter] = useState("ALL");
  const [feeStatusStudentFilter, setFeeStatusStudentFilter] = useState("ALL");
  const [feeMasterPage, setFeeMasterPage] = useState(1);
  const [feeMasterPageSize, setFeeMasterPageSize] = useState(10);
  const [studentInfoPage, setStudentInfoPage] = useState(1);
  const [studentInfoPageSize, setStudentInfoPageSize] = useState(10);
  const [studentInfoSearch, setStudentInfoSearch] = useState("");
  const [changeApprovalPage, setChangeApprovalPage] = useState(1);
  const [changeApprovalPageSize, setChangeApprovalPageSize] = useState(10);
  const [collectionRegisterPage, setCollectionRegisterPage] = useState(1);
  const [collectionRegisterPageSize, setCollectionRegisterPageSize] = useState(10);
  const [receiptSearch, setReceiptSearch] = useState("");

  const clearStatus = () => {
    setMessage("");
    setError("");
  };

  const loadAll = async () => {
    try {
      setLoading(true);
      setError("");

      const [dashboardResponse, classResponse, studentResponse, collectionResponse, changeRequestResponse] = await Promise.all([
        fetch(DASHBOARD_API),
        fetch(CLASSES_API),
        fetch(STUDENTS_API),
        fetch(COLLECTIONS_API),
        fetch(STUDENT_CHANGE_REQUESTS_API)
      ]);

      if (!dashboardResponse.ok || !classResponse.ok || !studentResponse.ok || !collectionResponse.ok || !changeRequestResponse.ok) {
        throw new Error("Unable to load the student management dashboard.");
      }

      const [dashboardData, classData, studentData, collectionData, changeRequestData] = await Promise.all([
        dashboardResponse.json(),
        classResponse.json(),
        studentResponse.json(),
        collectionResponse.json(),
        changeRequestResponse.json()
      ]);

      setDashboard(dashboardData);
      setClasses(classData);
      setStudents(studentData);
      setCollections(collectionData);
      setStudentChangeRequests(changeRequestData);
    } catch (loadError) {
      setError(loadError.message || "Something went wrong while loading data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const groupedMonthSummary = useMemo(() => {
    return dashboard.monthSummaries.reduce((accumulator, item) => {
      if (!accumulator[item.standard]) {
        accumulator[item.standard] = [];
      }
      accumulator[item.standard].push(item);
      return accumulator;
    }, {});
  }, [dashboard.monthSummaries]);

  const orderedClassNames = useMemo(() => {
    const ordered = [];
    const seen = new Set();

    const addClassName = (value) => {
      const normalized = normalizeClassName(value);
      if (!normalized || seen.has(normalized)) {
        return;
      }
      seen.add(normalized);
      ordered.push(normalized);
    };

    classes.forEach((item) => addClassName(item.name));
    defaultClassOrder.forEach(addClassName);
    students.forEach((student) => addClassName(student.standard));
    dashboard.classSummaries.forEach((item) => addClassName(item.standard));
    dashboard.monthSummaries.forEach((item) => addClassName(item.standard));
    dashboard.classCombinedStatuses?.forEach((item) => addClassName(item.standard));
    dashboard.classCumulativeStatuses?.forEach((item) => addClassName(item.standard));
    dashboard.vanCombinedStatuses?.forEach((item) => addClassName(item.standard));
    dashboard.vanCumulativeStatuses?.forEach((item) => addClassName(item.standard));
    dashboard.pendingStatuses.forEach((item) => addClassName(item.standard));

    return ordered;
  }, [
    classes,
    students,
    dashboard.classSummaries,
    dashboard.monthSummaries,
    dashboard.classCombinedStatuses,
    dashboard.classCumulativeStatuses,
    dashboard.vanCombinedStatuses,
    dashboard.vanCumulativeStatuses,
    dashboard.pendingStatuses
  ]);

  const compareClassValues = (left, right) => compareClassNames(left, right, orderedClassNames);

  const pendingAccounts = dashboard.pendingStatuses.filter((item) => Number(item.totalOutstanding) > 0).length;
  const selectedStudent = useMemo(
    () => students.find((student) => String(student.id) === String(collectionForm.studentId)) || null,
    [students, collectionForm.studentId]
  );
  const selectedParentStudent = useMemo(
    () => students.find((student) => String(student.id) === String(parentForm.studentId)) || null,
    [students, parentForm.studentId]
  );
  const previousCollectionStudentIdRef = useRef(null);
  useEffect(() => {
    if (!collectionForm.studentId) {
      previousCollectionStudentIdRef.current = null;
      return;
    }
    if (collectionForm.studentId !== previousCollectionStudentIdRef.current) {
      previousCollectionStudentIdRef.current = collectionForm.studentId;
      setCollectionForm((current) => ({ ...current, siblingCount: selectedStudent ? selectedStudent.siblingCount || 0 : 0 }));
    }
  }, [collectionForm.studentId, selectedStudent]);
  const collectionPreview = useMemo(
    () => buildCollectionPreview(collectionForm, selectedStudent),
    [collectionForm, selectedStudent]
  );
  const coveredMonthsPreview = useMemo(
    () => resolveCoveredMonths(collectionForm.paymentTenure, collectionForm.feeMonth, collectionForm.coveredMonths),
    [collectionForm.paymentTenure, collectionForm.feeMonth, collectionForm.coveredMonths]
  );
  const selectedReconciliationCollection = useMemo(
    () => collections.find((item) => String(item.studentId) === String(reconciliationForm.studentId)) || null,
    [collections, reconciliationForm.studentId]
  );
  const reconciliationSummary = useMemo(
    () => buildReconciliationSummary(collections, reconciliationForm.studentId),
    [collections, reconciliationForm.studentId]
  );
  const monthlyPaidRows = useMemo(
    () =>
      monthOptions.map((month) => [
        month,
        ...orderedClassNames.map((standard) => {
          const match = groupedMonthSummary[standard]?.find((row) => row.month === month);
          return match ? match.paidCount : 0;
        })
      ]),
    [groupedMonthSummary, orderedClassNames]
  );
  const dashboardClassOptions = useMemo(
    () =>
      orderedClassNames.filter((standard) =>
        students.some((student) => normalizeClassName(student.standard) === standard) ||
        dashboard.classSummaries.some((item) => normalizeClassName(item.standard) === standard)
      ),
    [orderedClassNames, students, dashboard.classSummaries]
  );
  const classMasterOptions = useMemo(() => {
    const options = classes.map((item) => item.name);
    if (studentForm.standard && !options.includes(studentForm.standard)) {
      options.push(studentForm.standard);
    }
    return options;
  }, [classes, studentForm.standard]);
  const familyReferenceOptions = useMemo(() => {
    const seen = new Set();
    const options = [];
    students.forEach((student) => {
      const value = (student.siblingReference || "").trim();
      if (value && !seen.has(value.toLowerCase())) {
        seen.add(value.toLowerCase());
        options.push(value);
      }
    });
    return options.sort((left, right) => left.localeCompare(right));
  }, [students]);
  const dashboardStudentOptions = useMemo(
    () =>
      [...dashboard.pendingStatuses]
        .filter((item) => feeStatusClassFilter === "ALL" || normalizeClassName(item.standard) === feeStatusClassFilter)
        .sort((left, right) => left.studentName.localeCompare(right.studentName))
        .map((item) => ({
          id: String(item.studentId),
          label: `${item.studentName} (${item.standard})`
        })),
    [dashboard.pendingStatuses, feeStatusClassFilter]
  );
  const classSummaryRows = useMemo(
    () =>
      [...dashboard.classSummaries]
        .sort((left, right) => compareClassValues(left.standard, right.standard))
        .map((item) => [item.standard, item.studentCount, formatCurrency(item.monthlyDemand), formatCurrency(item.outstanding)]),
    [dashboard.classSummaries, orderedClassNames]
  );
  const feeStatusRows = useMemo(
    () =>
      [...dashboard.pendingStatuses]
        .filter((item) => feeStatusClassFilter === "ALL" || normalizeClassName(item.standard) === feeStatusClassFilter)
        .filter((item) => feeStatusStudentFilter === "ALL" || String(item.studentId) === feeStatusStudentFilter)
        .sort((left, right) => compareClassValues(left.standard, right.standard) || left.studentName.localeCompare(right.studentName))
        .map((item) => [
          item.studentName,
          item.standard,
          item.latestFeeMonth || "-",
          formatCurrency(item.currentYearPending),
          formatCurrency(item.previousYearPending),
          formatCurrency(item.totalOutstanding),
          formatCurrency(item.advanceAmount)
        ]),
    [dashboard.pendingStatuses, feeStatusClassFilter, feeStatusStudentFilter, orderedClassNames]
  );
  const studentInformationRows = useMemo(
    () =>
      [...students]
        .filter((student) => {
          const query = studentInfoSearch.trim().toLowerCase();
          if (!query) return true;
          return [
            student.admissionNo,
            student.studentCode,
            student.studentName,
            student.standard,
            student.parentName,
            student.parentMobile,
            student.parentEmail,
            student.siblingReference
          ]
            .filter(Boolean)
            .some((value) => String(value).toLowerCase().includes(query));
        })
        .sort((left, right) => compareClassValues(left.standard, right.standard) || left.studentName.localeCompare(right.studentName))
        .map((student) => [
          student.admissionNo || "-",
          student.studentCode,
          student.studentName,
          student.standard,
          student.gender || "-",
          student.usesVan ? "Yes" : "No",
          student.boardingPoint || "-",
          student.parentName || "-",
          student.parentRelation || "-",
          student.parentMobile || "-",
          student.parentEmail || "-",
          student.siblingReference
            ? `${student.siblingReference} (${student.siblingCount || 0} sibling${student.siblingCount === 1 ? "" : "s"})`
            : "-",
          formatCurrency(student.totalFee),
          <button key={`view-edit-${student.id}`} type="button" className="inline-link" onClick={() => editStudent(student)}>
            Edit
          </button>
        ]),
    [students, orderedClassNames, studentInfoSearch]
  );
  const feeMasterRows = useMemo(
    () =>
      [...students]
        .sort((left, right) => compareClassValues(left.standard, right.standard) || left.studentName.localeCompare(right.studentName))
        .map((student) => [
          student.studentCode,
          student.studentName,
          student.standard,
          student.usesVan ? "Yes" : "No",
          student.siblingReference
            ? `${student.siblingReference} (${student.siblingCount || 0} sibling${student.siblingCount === 1 ? "" : "s"})`
            : "-",
          formatCurrency(student.classFee),
          formatCurrency(student.vanFee),
          formatCurrency(student.totalFee),
          <button key={`edit-${student.id}`} type="button" className="inline-link" onClick={() => editStudent(student)}>
            Edit
          </button>
        ]),
    [students, orderedClassNames]
  );
  const collectionRegisterRows = useMemo(
    () =>
      [...collections]
        .filter((item) => {
          const query = receiptSearch.trim().toLowerCase();
          if (!query) {
            return true;
          }
          return String(item.receiptNumber || "").toLowerCase().includes(query);
        })
        .sort(
          (left, right) =>
            String(right.receiptEntryDate || "").localeCompare(String(left.receiptEntryDate || "")) ||
            Number(right.id || 0) - Number(left.id || 0)
        )
        .map((item) => [
          item.receiptNumber || "-",
          item.receiptVoided ? "Voided" : item.receiptPrintCount > 0 ? `Printed ${item.receiptPrintCount} time(s)` : "Ready",
          item.paymentDate || "-",
          item.receiptEntryDate || "-",
          item.academicYear || "-",
          item.studentName,
          paymentTenureLabel(item.paymentTenure),
          (item.coveredMonths || []).join(", "),
          item.feeMonth,
          formatCurrency(Number(item.classTotalToBePaid || 0) - Number(item.classFineAmount || 0) + Number(item.classDiscountAmount || 0)),
          formatCurrency(item.classDiscountAmount),
          formatCurrency(item.classRemittedAmount),
          formatCurrency(item.vanDiscountAmount),
          formatCurrency(item.vanRemittedAmount),
          formatCurrency(item.totalPaid),
          formatCurrency(item.advanceBalance),
          [
            <button
              key={`receipt-${item.id}`}
              type="button"
              className="inline-link"
              disabled={item.receiptVoided}
              onClick={() => handleReceiptDownload(item, "DUPLICATE")}
            >
              Duplicate
            </button>,
            <button
              key={`void-${item.id}`}
              type="button"
              className="inline-link"
              disabled={item.receiptVoided}
              onClick={() => voidReceipt(item)}
            >
              Void
            </button>
          ]
        ]),
    [collections, receiptSearch]
  );
  const classSummaryColumns = ["Class", "Students", "Monthly Demand", "Outstanding"];
  const monthlyPaidColumns = ["Month", ...orderedClassNames];
  const feeStatusColumns = ["Student", "Class", "Latest Fee Month", "C-Yr Pending", "P-Yr Pending", "Outstanding", "Advance"];
  const feeStatusExportTitle = useMemo(() => {
    const titleParts = ["Fee Paid Status As Of Today"];
    if (feeStatusClassFilter !== "ALL") {
      titleParts.push(feeStatusClassFilter);
    }
    if (feeStatusStudentFilter !== "ALL") {
      const student = dashboard.pendingStatuses.find((item) => String(item.studentId) === feeStatusStudentFilter);
      if (student) {
        titleParts.push(student.studentName);
      }
    }
    return titleParts.join(" - ");
  }, [dashboard.pendingStatuses, feeStatusClassFilter, feeStatusStudentFilter]);
  const cumulativeMonthColumns = useMemo(
    () => ["Class", "Qty", ...dashboard.cumulativeMonths.map((month) => shortMonthLabel(month))],
    [dashboard.cumulativeMonths]
  );
  const oldPendingColumns = ["Period", "Remaining Old Pending"];
  const classCombinedColumns = useMemo(
    () => [
      "Class",
      "Qty",
      ...dashboard.cumulativeMonths.flatMap((month) => [`${shortMonthLabel(month)} P`, `${shortMonthLabel(month)} NP`])
    ],
    [dashboard.cumulativeMonths]
  );
  const classCombinedRows = useMemo(
    () =>
      [...(dashboard.classCombinedStatuses || [])]
        .sort((left, right) => compareClassValues(left.standard, right.standard))
        .map((item) => [
          item.standard,
          item.quantity,
          ...dashboard.cumulativeMonths.flatMap((month) => {
            const match = item.monthStatuses?.find((status) => status.month === month);
            return [match?.paidCount ?? 0, match?.unpaidCount ?? 0];
          })
        ]),
    [dashboard.classCombinedStatuses, dashboard.cumulativeMonths, orderedClassNames]
  );
  const classCumulativeRows = useMemo(
    () =>
      [...(dashboard.classCumulativeStatuses || [])]
        .sort((left, right) => compareClassValues(left.standard, right.standard))
        .map((item) => [
          item.standard,
          item.quantity,
          ...dashboard.cumulativeMonths.map((_, index) => item.bucketCounts?.[index] ?? 0)
        ]),
    [dashboard.classCumulativeStatuses, dashboard.cumulativeMonths, orderedClassNames]
  );
  const oldPendingRows = useMemo(
    () =>
      (dashboard.oldPendingTrend || []).map((item) => [
        item.periodLabel,
        formatCurrency(item.remainingAmount)
      ]),
    [dashboard.oldPendingTrend]
  );
  const vanCombinedColumns = useMemo(
    () => [
      "Class",
      "Qty",
      "Users",
      ...dashboard.cumulativeMonths.flatMap((month) => [`${shortMonthLabel(month)} P`, `${shortMonthLabel(month)} NP`])
    ],
    [dashboard.cumulativeMonths]
  );
  const vanCombinedRows = useMemo(
    () =>
      [...(dashboard.vanCombinedStatuses || [])]
        .sort((left, right) => compareClassValues(left.standard, right.standard))
        .map((item) => [
          item.standard,
          item.quantity,
          item.users,
          ...dashboard.cumulativeMonths.flatMap((month) => {
            const match = item.monthStatuses?.find((status) => status.month === month);
            return [match?.paidCount ?? 0, match?.unpaidCount ?? 0];
          })
        ]),
    [dashboard.vanCombinedStatuses, dashboard.cumulativeMonths, orderedClassNames]
  );
  const vanCumulativeRows = useMemo(
    () =>
      [...(dashboard.vanCumulativeStatuses || [])]
        .sort((left, right) => compareClassValues(left.standard, right.standard))
        .map((item) => [
          item.standard,
          item.quantity,
          ...dashboard.cumulativeMonths.map((_, index) => item.bucketCounts?.[index] ?? 0)
        ]),
    [dashboard.vanCumulativeStatuses, dashboard.cumulativeMonths, orderedClassNames]
  );

  const handleStudentChange = ({ target }) => {
    const value = target.type === "checkbox" ? target.checked : target.value;
    setStudentForm((current) => ({
      ...current,
      [target.name]: value,
      ...(target.name === "usesVan" && !value ? { vanDiscontinuedFromMonth: "" } : {})
    }));
  };

  const handleParentFormChange = ({ target }) => {
    if (target.name === "studentId") {
      const nextStudent = students.find((student) => String(student.id) === String(target.value));
      setParentForm({
        studentId: target.value,
        parentName: nextStudent?.parentName || "",
        parentRelation: nextStudent?.parentRelation || "",
        parentMobile: nextStudent?.parentMobile || "",
        parentEmail: nextStudent?.parentEmail || ""
      });
      return;
    }

    setParentForm((current) => ({ ...current, [target.name]: target.value }));
  };

  const handleCollectionChange = ({ target }) => {
    if (target.name === "studentId") {
      setShowClassDetails(false);
      setShowVanDetails(false);
      setShowPendingDetails(false);
    }
    setCollectionForm((current) => ({
      ...current,
      [target.name]: target.value,
      ...(target.name === "paymentTenure" && target.value !== "CUSTOM" ? { coveredMonths: [] } : {})
    }));
  };

  const toggleCoveredMonth = (month) => {
    setCollectionForm((current) => {
      const existingMonths = current.coveredMonths || [];
      const nextMonths = existingMonths.includes(month)
        ? existingMonths.filter((item) => item !== month)
        : [...existingMonths, month];
      return { ...current, coveredMonths: nextMonths };
    });
  };

  const handleReconciliationChange = ({ target }) => {
    setReconciliationForm((current) => ({ ...current, [target.name]: target.value }));
  };

  const handleCollectionFormKeyDown = (event) => {
    if (event.key === "Enter" && event.target.tagName !== "TEXTAREA") {
      event.preventDefault();
    }
  };

  const fetchNextStudentCode = async () => {
    setNextStudentCodeLoading(true);
    try {
      const response = await fetch(`${STUDENTS_API}/next-code`);
      if (response.ok) {
        const data = await response.json();
        setStudentForm((current) => ({ ...current, studentCode: data.nextStudentCode || current.studentCode }));
      }
    } catch {
      // Non-fatal: if this fails the field just stays as-is; save is still
      // protected by the server-side uniqueness check either way.
    } finally {
      setNextStudentCodeLoading(false);
    }
  };

  useEffect(() => {
    if (masterSection === "student" && !editingStudentId) {
      fetchNextStudentCode();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterSection, editingStudentId]);

  const saveStudent = async (event) => {
    event.preventDefault();
    if (!studentForm.changeRemark.trim()) {
      setError("Remark is required for student add and edit.");
      return;
    }
    if (!studentForm.effectiveDate) {
      setError("Effective date is required for student add and edit.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(editingStudentId ? STUDENT_CHANGE_REQUESTS_API : STUDENTS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...studentForm,
          ...(editingStudentId ? { studentId: editingStudentId } : {}),
          classFee: Number(studentForm.classFee || 0),
          vanFee: Number(studentForm.vanFee || 0)
        })
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Unable to save the student record."));
      }

      const wasCreate = !editingStudentId;
      setStudentForm(createInitialStudentForm());
      setEditingStudentId(null);
      setMessage(editingStudentId ? "Edit request submitted for approval." : "Student details saved successfully.");
      setActiveTab("master");
      setMasterSection(editingStudentId ? "approvals" : "student");
      window.scrollTo({ top: 0, behavior: "smooth" });
      if (wasCreate) {
        void fetchNextStudentCode();
      }
      await loadAll();
    } catch (saveError) {
      setError(saveError.message || "Unable to save the student record.");
    } finally {
      setBusy(false);
    }
  };

  const editStudent = (student) => {
    setEditingStudentId(student.id);
    setStudentForm({
      admissionNo: student.admissionNo || "",
      studentCode: student.studentCode,
      studentName: student.studentName,
      standard: student.standard,
      usesVan: student.usesVan,
      vanDiscontinuedFromMonth: student.vanDiscontinuedFromMonth || "",
      gender: student.gender || "",
      siblingReference: student.siblingReference || "",
      boardingPoint: student.boardingPoint || "",
      parentName: student.parentName || "",
      parentRelation: student.parentRelation || "",
      parentMobile: student.parentMobile || "",
      parentEmail: student.parentEmail || "",
      changeRemark: "",
      effectiveDate: todayString(),
      classFee: moneyFieldValue(student.classFee),
      vanFee: moneyFieldValue(student.vanFee)
    });
    setActiveTab("master");
    setMasterSection("student");
    setMessage("");
    setError("");
  };

  const handleClassFormChange = ({ target }) => {
    const value = target.type === "checkbox" ? target.checked : target.value;
    setClassForm((current) => ({ ...current, [target.name]: value }));
  };

  const saveClass = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(CLASSES_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: classForm.name,
          displayOrder: Number(classForm.displayOrder || classes.length + 1),
          active: classForm.active
        })
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Unable to save the class."));
      }

      setClassForm(createInitialClassForm());
      setMessage("Class created.");
      await loadAll();
    } catch (saveError) {
      setError(saveError.message || "Unable to save the class.");
    } finally {
      setBusy(false);
    }
  };

  const approveStudentChange = async (requestId) => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${STUDENT_CHANGE_REQUESTS_API}/${requestId}/approve`, { method: "POST" });
      if (!response.ok) {
        throw new Error(await readError(response, "Unable to approve the student change."));
      }
      setMessage("Student change approved.");
      await loadAll();
    } catch (approveError) {
      setError(approveError.message || "Unable to approve the student change.");
    } finally {
      setBusy(false);
    }
  };

  const rejectStudentChange = async (requestId) => {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${STUDENT_CHANGE_REQUESTS_API}/${requestId}/reject`, { method: "POST" });
      if (!response.ok) {
        throw new Error(await readError(response, "Unable to reject the student change."));
      }
      setMessage("Student change rejected.");
      await loadAll();
    } catch (rejectError) {
      setError(rejectError.message || "Unable to reject the student change.");
    } finally {
      setBusy(false);
    }
  };

  const saveCollection = async (event) => {
    event.preventDefault();
    if (!selectedStudent) {
      setError("Select a student from the filtered list before saving the fee collection entry.");
      return;
    }
    if (collectionForm.paymentTenure === "CUSTOM" && coveredMonthsPreview.length === 0) {
      setError("Select at least one covered month for custom tenure.");
      return;
    }
    if (
      (Number(collectionForm.classDiscountAmount || 0) > 0 || Number(collectionForm.vanDiscountAmount || 0) > 0) &&
      !String(collectionForm.discountRemarks || "").trim()
    ) {
      setError("Please enter discount remarks whenever a class or van discount is applied.");
      return;
    }
    if (collectionForm.classRemittedAmount !== "" && !isValidNonNegativeNumber(collectionForm.classRemittedAmount)) {
      setError("Class Paid Amount must be a valid non-negative number.");
      return;
    }
    if (collectionForm.siblingCount !== "" && !isValidNonNegativeNumber(collectionForm.siblingCount)) {
      setError("Sibling Count must be a valid non-negative whole number.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(COLLECTIONS_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...collectionForm,
          defaulterType: collectionPreview.defaulterType,
          coveredMonths: coveredMonthsPreview,
          studentId: Number(collectionForm.studentId),
          siblingCount: Number(collectionForm.siblingCount || 0),
          vanRemittedAmount: Number(collectionForm.vanRemittedAmount || 0),
          vanDiscountAmount: Number(collectionForm.vanDiscountAmount || 0),
          classRemittedAmount: Number(collectionForm.classRemittedAmount || 0),
          classDiscountAmount: Number(collectionForm.classDiscountAmount || 0),
          openingBalancePreviousYear: Number(collectionForm.openingBalancePreviousYear || 0),
          pendingCurrentYearPaidAmount: Number(collectionForm.pendingCurrentYearPaidAmount || 0),
          pendingPreviousYearPaidAmount: Number(collectionForm.pendingPreviousYearPaidAmount || 0),
          vanRemittedDate: collectionForm.vanRemittedDate || null,
          classRemittedDate: collectionForm.classRemittedDate || null,
          pendingCurrentYearPaidDate: collectionForm.pendingCurrentYearPaidDate || null,
          pendingPreviousYearPaidDate: collectionForm.pendingPreviousYearPaidDate || null,
          paymentDate: collectionForm.paymentDate || null,
          receiptEntryDate: collectionForm.receiptEntryDate || null
        })
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Unable to save the fee collection entry."));
      }

      const savedCollection = await response.json();

      setCollections((current) => [
        savedCollection,
        ...current.filter((item) => String(item.id) !== String(savedCollection.id))
      ]);
      await handleReceiptDownload(savedCollection, "ORIGINAL");

      setCollectionForm(createInitialCollectionForm(session.displayName || session.email || ""));
      setShowClassDetails(false);
      setShowVanDetails(false);
      setShowPendingDetails(false);
      setMessage("Student fee collected successfully.");
      setActiveTab("collections");
      setCollectionSection("entry");
      window.scrollTo({ top: 0, behavior: "smooth" });
      void loadAll();
    } catch (saveError) {
      setError(saveError.message || "Unable to save the fee collection entry.");
    } finally {
      setBusy(false);
    }
  };

  const saveParentDetails = async (event) => {
    event.preventDefault();
    if (!selectedParentStudent) {
      setError("Select a student before saving parent details.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${STUDENTS_API}/${selectedParentStudent.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          admissionNo: selectedParentStudent.admissionNo || "",
          studentCode: selectedParentStudent.studentCode,
          studentName: selectedParentStudent.studentName,
          standard: selectedParentStudent.standard,
          usesVan: selectedParentStudent.usesVan,
          vanDiscontinuedFromMonth: selectedParentStudent.vanDiscontinuedFromMonth || "",
          gender: selectedParentStudent.gender || "",
          siblingReference: selectedParentStudent.siblingReference || "",
          boardingPoint: selectedParentStudent.boardingPoint || "",
          parentName: parentForm.parentName,
          parentRelation: parentForm.parentRelation,
          parentMobile: parentForm.parentMobile,
          parentEmail: parentForm.parentEmail,
          classFee: Number(selectedParentStudent.classFee || 0),
          vanFee: Number(selectedParentStudent.vanFee || 0)
        })
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Unable to save parent details."));
      }

      setMessage("Parent details saved.");
      await loadAll();
    } catch (saveError) {
      setError(saveError.message || "Unable to save parent details.");
    } finally {
      setBusy(false);
    }
  };

  const importWorkbook = async (event) => {
    event.preventDefault();
    if (!importFile) {
      setError("Choose the SEMS workbook before importing.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", importFile);
      const response = await fetch(IMPORT_API, { method: "POST", body: formData });

      if (!response.ok) {
        throw new Error(await readError(response, "Unable to import the workbook."));
      }

      const result = await response.json();
      setImportFile(null);
      setMessage(
        `Workbook imported. ${result.importedStudents} students and ${result.importedCollections} fee rows were loaded.`
      );
      if (result.warnings?.length) {
        setError(result.warnings.slice(0, 3).join(" | "));
      }
      await loadAll();
    } catch (importError) {
      setError(importError.message || "Unable to import the workbook.");
    } finally {
      setBusy(false);
    }
  };

  const exportTableToExcel = async (title, columns, rows) => {
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(title.slice(0, 31));
      const emblem = await loadEmblemAsset();
      const layoutColumnCount = columns.length;
      const columnWidths = Array.from({ length: layoutColumnCount }, (_, index) =>
        Math.max(18, estimateColumnWidth(columns[index], rows, index))
      );

      worksheet.properties.defaultRowHeight = 22;
      worksheet.views = [{ showGridLines: false }];
      clearWorksheetArea(worksheet, 1, 1, 4, layoutColumnCount);
      worksheet.columns = columnWidths.map((width) => ({ width }));
      worksheet.getRow(1).height = 28;
      worksheet.getRow(2).height = 22;
      worksheet.getRow(5).height = 24;

      if (emblem?.buffer) {
        const imageId = workbook.addImage({ buffer: emblem.buffer, extension: "png" });
        worksheet.addImage(imageId, {
          tl: { col: 0, row: 0 },
          ext: { width: 72, height: 72 }
        });
      }

      const titleStartColumn = layoutColumnCount >= 4 ? 2 : 1;
      const titleEndColumn = layoutColumnCount >= 4 ? layoutColumnCount - 1 : layoutColumnCount;
      const titleCell = `${columnLetter(titleStartColumn)}1`;
      const titleRange = `${titleCell}:${columnLetter(titleEndColumn)}1`;
      worksheet.mergeCells(titleRange);
      worksheet.getCell(titleCell).value = title;
      worksheet.getCell(titleCell).font = { size: 18, bold: true, color: { argb: "102748" } };
      worksheet.getCell(titleCell).alignment = {
        vertical: "middle",
        horizontal: layoutColumnCount >= 4 ? "center" : "left"
      };

      const generatedCell = `${columnLetter(layoutColumnCount)}2`;
      worksheet.getCell(generatedCell).value = `Generated on ${new Date().toLocaleString("en-IN")}`;
      worksheet.getCell(generatedCell).font = { size: 10, color: { argb: "5A6D84" } };
      worksheet.getCell(generatedCell).alignment = { vertical: "middle", horizontal: "right" };

      const headerRowIndex = 5;
      const headerRow = worksheet.getRow(headerRowIndex);
      columns.forEach((column, index) => {
        const cell = headerRow.getCell(index + 1);
        cell.value = column;
        cell.font = { bold: true, color: { argb: "FFFFFF" } };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "184EA7" }
        };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        cell.border = thinBorder();
      });

      rows.forEach((row, rowIndex) => {
        const worksheetRow = worksheet.getRow(headerRowIndex + rowIndex + 1);
        row.forEach((value, cellIndex) => {
          const cell = worksheetRow.getCell(cellIndex + 1);
          cell.value = exportCellValue(value);
          cell.border = thinBorder();
          cell.alignment = { vertical: "middle", horizontal: cellIndex === 0 ? "left" : "center" };
        });
      });

      const buffer = await workbook.xlsx.writeBuffer();
      triggerDownload(buffer, `${slugify(title)}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    } catch (exportError) {
      setError(exportError.message || `Unable to export ${title} to Excel.`);
    }
  };

  const exportTableToPdf = async (title, columns, rows) => {
    try {
      const pdf = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
      const emblem = await loadEmblemAsset();

      if (emblem?.dataUrl) {
        pdf.addImage(emblem.dataUrl, "PNG", 40, 24, 54, 54);
      }

      pdf.setFontSize(18);
      pdf.text(title, 108, 42);
      pdf.setFontSize(10);
      pdf.setTextColor(90, 109, 132);
      pdf.text(`Generated on ${new Date().toLocaleString("en-IN")}`, 108, 60);
      pdf.setTextColor(0, 0, 0);

      autoTable(pdf, {
        startY: 92,
        head: [columns],
        body: rows.map((row) => row.map((value) => exportCellValue(value))),
        styles: { fontSize: 9, cellPadding: 8 },
        headStyles: { fillColor: [24, 78, 167] },
        alternateRowStyles: { fillColor: [245, 248, 252] }
      });

      pdf.save(`${slugify(title)}.pdf`);
    } catch (exportError) {
      setError(exportError.message || `Unable to export ${title} to PDF.`);
    }
  };

  const handleReceiptDownload = async (collection, copyType = "DUPLICATE") => {
    try {
      const response = await fetch(`${COLLECTIONS_API}/${collection.id}/receipt/print`, { method: "POST" });
      if (!response.ok) {
        throw new Error(await readError(response, "Unable to register the receipt print action."));
      }
      const updatedCollection = await response.json();
      setCollections((current) =>
        current.map((item) => (String(item.id) === String(updatedCollection.id) ? updatedCollection : item))
      );
      await downloadFeeReceipt(updatedCollection, copyType);
    } catch (receiptError) {
      setError(receiptError.message || "Unable to generate duplicate receipt.");
    }
  };

  const voidReceipt = async (collection) => {
    const reason = window.prompt(`Void receipt ${collection.receiptNumber}.\nEnter reason:`)?.trim();
    if (!reason) {
      return;
    }

    try {
      const response = await fetch(`${COLLECTIONS_API}/${collection.id}/receipt/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason })
      });
      if (!response.ok) {
        throw new Error(await readError(response, "Unable to void the receipt."));
      }
      const updatedCollection = await response.json();
      setCollections((current) =>
        current.map((item) => (String(item.id) === String(updatedCollection.id) ? updatedCollection : item))
      );
      setMessage(`Receipt ${updatedCollection.receiptNumber} voided.`);
    } catch (voidError) {
      setError(voidError.message || "Unable to void the receipt.");
    }
  };

  const downloadFeeReceipt = async (collection, copyType = "ORIGINAL") => {
    try {
      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const emblem = await loadEmblemAsset();
      const coveredMonths = (collection.coveredMonths || []).join(", ") || collection.feeMonth || "-";
      const studentLabel = `${collection.studentName || "-"} (${collection.studentCode || "-"})`;

      if (emblem?.dataUrl) {
        pdf.addImage(emblem.dataUrl, "PNG", 40, 28, 58, 58);
      }

      pdf.setFontSize(20);
      pdf.setTextColor(16, 39, 72);
      pdf.text(SCHOOL_RECEIPT_HEADER.name + " Fee Receipt", 120, 40);
      pdf.setFontSize(10);
      pdf.setTextColor(90, 109, 132);
      pdf.text(SCHOOL_RECEIPT_HEADER.address, 120, 58);
      pdf.text(SCHOOL_RECEIPT_HEADER.contact, 120, 74);
      pdf.text(`Receipt No: ${collection.receiptNumber || "-"}`, 120, 90);
      pdf.text(`${copyType} COPY`, 470, 40);
      pdf.text(`Generated on ${new Date().toLocaleString("en-IN")}`, 360, 90);
      pdf.setDrawColor(214, 225, 239);
      pdf.line(40, 110, 555, 110);

      autoTable(pdf, {
        startY: 126,
        theme: "grid",
        styles: { fontSize: 10, cellPadding: 8, valign: "middle" },
        columnStyles: {
          0: { cellWidth: 160, fontStyle: "bold", fillColor: [244, 247, 251] },
          1: { cellWidth: 355 }
        },
        body: [
          ["Student", studentLabel],
          ["Class", collection.standard || "-"],
          ["Academic Year", collection.academicYear || "-"],
          ["Payment Date", collection.paymentDate || collection.receiptEntryDate || "-"],
          ["Receipt Entry Date", collection.receiptEntryDate || "-"],
          ["Payment Mode", collection.paymentMode || "-"],
          ["Collected By", collection.collectedBy || "-"],
          ["Tenure", paymentTenureLabel(collection.paymentTenure)],
          ["Covered Months", coveredMonths],
          ["Receipt Status", collection.receiptVoided ? `VOIDED${collection.voidReason ? ` - ${collection.voidReason}` : ""}` : "ACTIVE"],
          ["Remarks", collection.remarks || "-"]
        ]
      });

      autoTable(pdf, {
        startY: pdf.lastAutoTable.finalY + 18,
        head: [[
          "Class Fee",
          "Class Discount",
          "Class Fine",
          "Class Paid",
          "Van Fee",
          "Van Discount",
          "Van Fine",
          "Van Paid"
        ]],
        body: [[
          formatPlainAmount(Number(collection.classTotalToBePaid || 0) - Number(collection.classFineAmount || 0) + Number(collection.classDiscountAmount || 0)),
          formatPlainAmount(collection.classDiscountAmount),
          formatPlainAmount(collection.classFineAmount),
          formatPlainAmount(collection.classRemittedAmount),
          formatPlainAmount(Number(collection.vanTotalToBePaid || 0) - Number(collection.vanFineAmount || 0) + Number(collection.vanDiscountAmount || 0)),
          formatPlainAmount(collection.vanDiscountAmount),
          formatPlainAmount(collection.vanFineAmount),
          formatPlainAmount(collection.vanRemittedAmount)
        ]],
        styles: { fontSize: 9, cellPadding: 7, halign: "center" },
        headStyles: { fillColor: [24, 78, 167] },
        alternateRowStyles: { fillColor: [245, 248, 252] }
      });

      autoTable(pdf, {
        startY: pdf.lastAutoTable.finalY + 18,
        theme: "grid",
        styles: { fontSize: 10, cellPadding: 8 },
        columnStyles: {
          0: { cellWidth: 160, fontStyle: "bold", fillColor: [244, 247, 251] },
          1: { cellWidth: 120, halign: "right" },
          2: { cellWidth: 140, fontStyle: "bold", fillColor: [244, 247, 251] },
          3: { cellWidth: 95, halign: "right" }
        },
        body: [
          ["Pending C-Yr Paid", formatPlainAmount(collection.pendingCurrentYearPaidAmount), "Pending P-Yr Paid", formatPlainAmount(collection.pendingPreviousYearPaidAmount)],
          ["Total Paid", formatPlainAmount(collection.totalPaid), "Advance / Balance", formatPlainAmount(collection.advanceBalance)],
          ["Current Year Pending", formatPlainAmount(collection.currentYearPending), "Previous Year Pending", formatPlainAmount(collection.previousYearPending)]
        ]
      });

      const footerY = pdf.lastAutoTable.finalY + 42;
      pdf.setFontSize(10);
      pdf.setTextColor(90, 109, 132);
      pdf.text("Parent Signature", 40, footerY);
      pdf.text("Office Signature", 430, footerY);
      pdf.line(40, footerY - 10, 180, footerY - 10);
      pdf.line(390, footerY - 10, 555, footerY - 10);

      pdf.save(`${collection.receiptNumber || `receipt-${collection.id}`}.pdf`);
    } catch (receiptError) {
      throw new Error(receiptError.message || "Unable to generate fee receipt.");
    }
  };

  return (
    <div className="workspace-shell">
      <div className="aurora-bg aurora-one" />
      <div className="aurora-bg aurora-two" />

      <main className="workspace-page">
        {activeTab === "dashboard" ? (
          <section className="dashboard-hero">
            <div className="dashboard-hero-copy">
              <p className="eyebrow">Admin workspace</p>
              <h1>SEMS dashboard with the core admin tabs, redesigned for a cleaner modern workflow.</h1>
              <p className="lead">
                Signed in as {session.email}. The business rules and tab structure stay the same, while the
                dashboard, tables, and forms use a more refined product-style layout.
              </p>
            </div>

            <div className="dashboard-actions">
              <div className="hero-stat-stack">
                <MetricTile label="Students" value={String(dashboard.totalStudents)} />
                <MetricTile label="Collections" value={String(dashboard.totalCollections)} />
                <MetricTile label="Outstanding" value={formatCurrency(dashboard.totalOutstanding)} />
              </div>
              <button type="button" className="ghost-button" onClick={onLogout}>
                Sign out
              </button>
            </div>
          </section>
        ) : (
          <section className="compact-hero">
            <div className="compact-hero-copy">
              <p className="eyebrow">Admin workspace</p>
              <span className="compact-hero-email">Signed in as {session.email}</span>
            </div>
            <button type="button" className="ghost-button" onClick={onLogout}>
              Sign out
            </button>
          </section>
        )}

        {error ? <div className="alert error">{error}</div> : null}
        {message ? <div className="alert success">{message}</div> : null}

        <nav className="modern-tab-bar sticky-tab-bar" aria-label="Application sections">
          {adminTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? "modern-tab active" : "modern-tab"}
              onClick={() => {
                clearStatus();
                setActiveTab(tab.id);
              }}
            >
              <strong>{tab.label}</strong>
              <span>{tab.caption}</span>
            </button>
          ))}
        </nav>

        {activeTab === "dashboard" ? (
          <section className="view-panel">
            <Panel
              title="Dashboard View"
              subtitle="Synopsis, fee status, class-wise review, and today's pending picture in one admin surface."
            >
              <div className="stats-row">
                <StatCard label="Collection entries" value={dashboard.totalCollections} />
                <StatCard label="Collected so far" value={formatCurrency(dashboard.totalCollected)} />
                <StatCard label="Classes tracked" value={dashboard.classSummaries.length} />
                <StatCard label="Pending accounts" value={pendingAccounts} />
              </div>

              <Panel
                title="Class-wise Dashboard"
                subtitle="Total students, monthly fee demand, and outstanding balance by class based on each student's latest recorded receipt."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Class-wise Dashboard", classSummaryColumns, classSummaryRows)}
                    onPdf={() => exportTableToPdf("Class-wise Dashboard", classSummaryColumns, classSummaryRows)}
                  />
                }
              >
                <DataTable
                  columns={classSummaryColumns}
                  rows={classSummaryRows}
                  emptyText="No class summaries yet."
                />
              </Panel>

              <Panel
                title="Monthly Paid Status"
                subtitle="Month-wise paid counts across all classes so users can compare a single month in one row."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Monthly Paid Status", monthlyPaidColumns, monthlyPaidRows)}
                    onPdf={() => exportTableToPdf("Monthly Paid Status", monthlyPaidColumns, monthlyPaidRows)}
                  />
                }
              >
                <PaginatedDataTable
                  columns={monthlyPaidColumns}
                  rows={monthlyPaidRows}
                  emptyText="No monthly paid status yet."
                  page={monthlyPaidPage}
                  pageSize={monthlyPaidPageSize}
                  onPageChange={setMonthlyPaidPage}
                  onPageSizeChange={(size) => {
                    setMonthlyPaidPageSize(size);
                    setMonthlyPaidPage(1);
                  }}
                />
              </Panel>

              <Panel
                title="Fee Paid Status As Of Today"
                subtitle="Current-year pending, previous-year pending, outstanding, and advance status by student with class filtering."
                actions={
                  <div className="panel-actions panel-actions-wide">
                    <label className="page-size-control">
                      <span>Class</span>
                      <select
                        value={feeStatusClassFilter}
                        onChange={(event) => {
                          setFeeStatusClassFilter(event.target.value);
                          setFeeStatusStudentFilter("ALL");
                          setFeeStatusPage(1);
                        }}
                      >
                        <option value="ALL">All Classes</option>
                        {dashboardClassOptions.map((standard) => (
                          <option key={standard} value={standard}>
                            {standard}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="page-size-control">
                      <span>Student</span>
                      <select
                        value={feeStatusStudentFilter}
                        onChange={(event) => {
                          setFeeStatusStudentFilter(event.target.value);
                          setFeeStatusPage(1);
                        }}
                      >
                        <option value="ALL">All Students</option>
                        {dashboardStudentOptions.map((student) => (
                          <option key={student.id} value={student.id}>
                            {student.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <PanelActions
                      onExcel={() => exportTableToExcel(feeStatusExportTitle, feeStatusColumns, feeStatusRows)}
                      onPdf={() => exportTableToPdf(feeStatusExportTitle, feeStatusColumns, feeStatusRows)}
                    />
                  </div>
                }
              >
                <PaginatedDataTable
                  columns={feeStatusColumns}
                  rows={feeStatusRows}
                  emptyText="No pending fee data yet."
                  page={feeStatusPage}
                  pageSize={feeStatusPageSize}
                  onPageChange={setFeeStatusPage}
                  onPageSizeChange={(size) => {
                    setFeeStatusPageSize(size);
                    setFeeStatusPage(1);
                  }}
                />
              </Panel>
            </Panel>
          </section>
        ) : null}

        {activeTab === "cumulative" ? (
          <section className="view-panel">
            <Panel
              title="Cumulative View"
              subtitle={`Workbook-inspired cumulative fee analysis${dashboard.activeAcademicYear ? ` for ${dashboard.activeAcademicYear}` : ""}.`}
            >
              <Panel
                title="Not Paid & Paid Combined Status View For Class"
                subtitle="Paid and unpaid class-fee counts by class across the available academic months."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Class Fee Combined Status", classCombinedColumns, classCombinedRows)}
                    onPdf={() => exportTableToPdf("Class Fee Combined Status", classCombinedColumns, classCombinedRows)}
                  />
                }
              >
                <DataTable
                  columns={classCombinedColumns}
                  rows={classCombinedRows}
                  emptyText="No class cumulative status data yet."
                  compact
                />
              </Panel>

              <Panel
                title="Not Paid Cumulative Month View"
                subtitle="Student counts bucketed by how many class-fee months remain unpaid."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Class Fee Cumulative Month View", cumulativeMonthColumns, classCumulativeRows)}
                    onPdf={() => exportTableToPdf("Class Fee Cumulative Month View", cumulativeMonthColumns, classCumulativeRows)}
                  />
                }
              >
                <DataTable
                  columns={cumulativeMonthColumns}
                  rows={classCumulativeRows}
                  emptyText="No class cumulative month data yet."
                  compact
                />
              </Panel>

              <Panel
                title="Old Pending 25-26 Status View"
                subtitle="Opening previous-year pending balance reduced over each recorded payment period."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Old Pending Status View", oldPendingColumns, oldPendingRows)}
                    onPdf={() => exportTableToPdf("Old Pending Status View", oldPendingColumns, oldPendingRows)}
                  />
                }
              >
                <DataTable
                  columns={oldPendingColumns}
                  rows={oldPendingRows}
                  emptyText="No previous-year pending trend data yet."
                />
              </Panel>

              <Panel
                title="Not Paid & Paid Combined Status View For Van"
                subtitle="Van-fee users, paid counts, and unpaid counts by class for the available academic months."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Van Fee Combined Status", vanCombinedColumns, vanCombinedRows)}
                    onPdf={() => exportTableToPdf("Van Fee Combined Status", vanCombinedColumns, vanCombinedRows)}
                  />
                }
              >
                <DataTable
                  columns={vanCombinedColumns}
                  rows={vanCombinedRows}
                  emptyText="No van cumulative status data yet."
                  compact
                />
              </Panel>

              <Panel
                title="Not Paid Cumulative Month View For Van"
                subtitle="Van-user counts bucketed by cumulative unpaid van-fee months."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Van Fee Cumulative Month View", cumulativeMonthColumns, vanCumulativeRows)}
                    onPdf={() => exportTableToPdf("Van Fee Cumulative Month View", cumulativeMonthColumns, vanCumulativeRows)}
                  />
                }
              >
                <DataTable
                  columns={cumulativeMonthColumns}
                  rows={vanCumulativeRows}
                  emptyText="No van cumulative month data yet."
                  compact
                />
              </Panel>
            </Panel>
          </section>
        ) : null}

        {activeTab === "master" ? (
          <section className="view-panel">
            <Panel title="Master" subtitle="Manage classes, student setup, parent details, and student change approvals.">
              <div className="subtab-row">
                <button
                  type="button"
                  className={masterSection === "student" ? "subtab-button active" : "subtab-button"}
                  onClick={() => {
                    clearStatus();
                    setMasterSection("student");
                  }}
                >
                  {editingStudentId ? "Edit Student" : "Add Student"}
                </button>
                <button
                  type="button"
                  className={masterSection === "parent" ? "subtab-button active" : "subtab-button"}
                  onClick={() => {
                    clearStatus();
                    setMasterSection("parent");
                  }}
                >
                  Parent Details
                </button>
                <button
                  type="button"
                  className={masterSection === "class" ? "subtab-button active" : "subtab-button"}
                  onClick={() => {
                    clearStatus();
                    setMasterSection("class");
                  }}
                >
                  Add Class
                </button>
                <button
                  type="button"
                  className={masterSection === "approvals" ? "subtab-button active" : "subtab-button"}
                  onClick={() => {
                    clearStatus();
                    setMasterSection("approvals");
                  }}
                >
                  Change Approvals
                </button>
              </div>

              {masterSection === "student" ? (
                <form className="modern-form-grid" onSubmit={saveStudent}>
                  <Field label="Admission No">
                    <input name="admissionNo" value={studentForm.admissionNo} onChange={handleStudentChange} />
                  </Field>
                  {(() => {
                    const autoGenerationFailed = !editingStudentId && !nextStudentCodeLoading && !studentForm.studentCode;
                    const isLocked = !editingStudentId && !autoGenerationFailed;
                    return (
                      <Field label={editingStudentId ? "Student ID" : "Student ID (auto-generated)"}>
                        <input
                          name="studentCode"
                          required
                          value={nextStudentCodeLoading && !editingStudentId ? "Generating..." : studentForm.studentCode}
                          onChange={handleStudentChange}
                          readOnly={isLocked}
                          placeholder={autoGenerationFailed ? "Could not auto-generate — enter manually" : undefined}
                          title={isLocked ? "Student IDs are assigned automatically, one more than the last one used." : undefined}
                        />
                      </Field>
                    );
                  })()}
                  <Field label="Student Name">
                    <input name="studentName" required value={studentForm.studentName} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Class">
                    <select name="standard" required value={studentForm.standard} onChange={handleStudentChange}>
                      <option value="">Select class</option>
                      {classMasterOptions.map((className) => (
                        <option key={className} value={className}>
                          {className}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Gender">
                    <select name="gender" value={studentForm.gender} onChange={handleStudentChange}>
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Transgender">Transgender</option>
                    </select>
                  </Field>
                  <Field label="Sibling Reference / Family Group">
                    <input
                      name="siblingReference"
                      list="family-reference-options"
                      value={studentForm.siblingReference}
                      onChange={handleStudentChange}
                      placeholder="Type or pick an existing family name"
                    />
                    <datalist id="family-reference-options">
                      {familyReferenceOptions.map((option) => (
                        <option key={option} value={option} />
                      ))}
                    </datalist>
                    {editingStudentId && studentForm.siblingReference ? (
                      <span className="field-hint">
                        {(() => {
                          const match = students.find((student) => student.id === editingStudentId);
                          const count = match ? match.siblingCount : 0;
                          return count > 0
                            ? `${count} other student${count === 1 ? "" : "s"} share this family group.`
                            : "No other student currently shares this family group.";
                        })()}
                      </span>
                    ) : null}
                  </Field>
                  <Field label="Boarding Point">
                    <input name="boardingPoint" value={studentForm.boardingPoint} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Transport">
                    <label className="checkbox-card">
                      <input type="checkbox" name="usesVan" checked={studentForm.usesVan} onChange={handleStudentChange} />
                      <span>Uses school van</span>
                    </label>
                  </Field>
                  <Field label="Van Discontinued From Month">
                    <select
                      name="vanDiscontinuedFromMonth"
                      value={studentForm.vanDiscontinuedFromMonth}
                      onChange={handleStudentChange}
                      disabled={!studentForm.usesVan}
                    >
                      <option value="">Till academic year end</option>
                      {monthOptions.map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Class Fee">
                    <input type="number" min="0" step="0.01" name="classFee" value={studentForm.classFee} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Van Fee">
                    <input type="number" min="0" step="0.01" name="vanFee" value={studentForm.vanFee} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Remark" wide>
                    <textarea name="changeRemark" rows="3" value={studentForm.changeRemark} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Effective Date">
                    <input type="date" name="effectiveDate" value={studentForm.effectiveDate} onChange={handleStudentChange} />
                  </Field>
                  <div className="form-actions wide">
                    <button type="submit" className="primary-button" disabled={busy}>
                      {busy ? "Working..." : editingStudentId ? "Submit edit for approval" : "Save student"}
                    </button>
                    {editingStudentId ? (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setEditingStudentId(null);
                          setStudentForm(createInitialStudentForm());
                        }}
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                </form>
              ) : masterSection === "parent" ? (
                <form className="modern-form-grid" onSubmit={saveParentDetails}>
                  <Field label="Student">
                    <SearchableStudentField
                      students={students}
                      value={parentForm.studentId}
                      onSelect={(studentId) => handleParentFormChange({ target: { name: "studentId", value: studentId } })}
                      placeholder="Type student ID or name"
                    />
                  </Field>
                  <Field label="Class">
                    <input value={selectedParentStudent?.standard || ""} readOnly />
                  </Field>
                  <Field label="Parent Name">
                    <input name="parentName" value={parentForm.parentName} onChange={handleParentFormChange} />
                  </Field>
                  <Field label="Relation">
                    <input name="parentRelation" value={parentForm.parentRelation} onChange={handleParentFormChange} placeholder="Mother / Father / Guardian" />
                  </Field>
                  <Field label="Mobile Number">
                    <input name="parentMobile" value={parentForm.parentMobile} onChange={handleParentFormChange} placeholder="10-digit mobile number" />
                  </Field>
                  <Field label="Parent Email">
                    <input type="email" name="parentEmail" value={parentForm.parentEmail} onChange={handleParentFormChange} placeholder="parent@email.com" />
                  </Field>
                  <div className="form-actions wide">
                    <button type="submit" className="primary-button" disabled={busy || !selectedParentStudent}>
                      {busy ? "Working..." : "Save parent details"}
                    </button>
                  </div>
                </form>
              ) : masterSection === "class" ? (
                <div className="stack-panel">
                  <form className="modern-form-grid" onSubmit={saveClass}>
                    <Field label="Class Name">
                      <input name="name" required value={classForm.name} onChange={handleClassFormChange} placeholder="Eg. VIII" />
                    </Field>
                    <Field label="Display Order">
                      <input type="number" min="0" name="displayOrder" value={classForm.displayOrder} onChange={handleClassFormChange} placeholder={String(classes.length + 1)} />
                    </Field>
                    <Field label="Status">
                      <label className="checkbox-card">
                        <input type="checkbox" name="active" checked={classForm.active} onChange={handleClassFormChange} />
                        <span>Active class</span>
                      </label>
                    </Field>
                    <div className="form-actions wide">
                      <button type="submit" className="primary-button" disabled={busy}>
                        {busy ? "Working..." : "Save class"}
                      </button>
                    </div>
                  </form>

                  <DataTable
                    columns={["Class", "Display Order", "Status"]}
                    rows={classes.map((item) => [item.name, item.displayOrder, item.active ? "Active" : "Inactive"])}
                    emptyText="No classes found."
                  />
                </div>
              ) : (
                <PaginatedDataTable
                  columns={["Student ID", "Name", "Operation", "Class Fee", "Van Fee", "Effective Date", "Remark", "Status", "Action"]}
                  rows={studentChangeRequests.map((item) => [
                    item.studentCode,
                    item.studentName,
                    item.operation,
                    formatCurrency(item.classFee),
                    formatCurrency(item.vanFee),
                    item.effectiveDate || "-",
                    item.changeRemark || "-",
                    item.approvalStatus,
                    item.approvalStatus === "PENDING" ? (
                      <div className="inline-actions" key={`action-${item.id}`}>
                        <button type="button" className="inline-link" onClick={() => approveStudentChange(item.id)}>
                          Approve
                        </button>
                        <button type="button" className="inline-link" onClick={() => rejectStudentChange(item.id)}>
                          Reject
                        </button>
                      </div>
                    ) : (
                      "-"
                    )
                  ])}
                  emptyText="No change requests yet."
                  page={changeApprovalPage}
                  pageSize={changeApprovalPageSize}
                  onPageChange={setChangeApprovalPage}
                  onPageSizeChange={(size) => {
                    setChangeApprovalPageSize(size);
                    setChangeApprovalPage(1);
                  }}
                />
              )}
            </Panel>
          </section>
        ) : null}

        {activeTab === "student-info" ? (
          <section className="view-panel">
            <Panel title="Student Information" subtitle="Full student directory with admission, class, parent, and sibling details.">
              <PaginatedDataTable
                columns={[
                  "Admission No",
                  "Student ID",
                  "Name",
                  "Class",
                  "Gender",
                  "Van",
                  "Boarding Point",
                  "Parent Name",
                  "Relation",
                  "Parent Mobile",
                  "Parent Email",
                  "Sibling Reference",
                  "Total Fee",
                  "Action"
                ]}
                rows={studentInformationRows}
                emptyText="No students found."
                page={studentInfoPage}
                pageSize={studentInfoPageSize}
                onPageChange={setStudentInfoPage}
                onPageSizeChange={(size) => {
                  setStudentInfoPageSize(size);
                  setStudentInfoPage(1);
                }}
                extraControls={
                  <label className="table-search-control">
                    <span>Search</span>
                    <input
                      type="search"
                      value={studentInfoSearch}
                      onChange={(event) => {
                        setStudentInfoSearch(event.target.value);
                        setStudentInfoPage(1);
                      }}
                      placeholder="Name, admission no, class, parent, sibling..."
                    />
                  </label>
                }
              />
            </Panel>
          </section>
        ) : null}

        {activeTab === "students" ? (
          <section className="view-panel">
            <Panel title="Student Fee Information" subtitle="Fee master overview for student fee setup and quick edits.">
              <PaginatedDataTable
                columns={["Student ID", "Name", "Class", "Van", "Sibling Reference", "Class Fee", "Van Fee", "Total", "Action"]}
                rows={feeMasterRows}
                emptyText="No students found."
                page={feeMasterPage}
                pageSize={feeMasterPageSize}
                onPageChange={setFeeMasterPage}
                onPageSizeChange={(size) => {
                  setFeeMasterPageSize(size);
                  setFeeMasterPage(1);
                }}
              />
            </Panel>
          </section>
        ) : null}

        {activeTab === "collections" ? (
          <section className="view-panel">
            <Panel title="Fee Collection Information" subtitle="Switch between recording new entries and browsing the register.">
              <div className="subtab-row">
                <button
                  type="button"
                  className={collectionSection === "entry" ? "subtab-button active" : "subtab-button"}
                  onClick={() => {
                    clearStatus();
                    setCollectionSection("entry");
                  }}
                >
                  Record Fee Collection
                </button>
                <button
                  type="button"
                  className={collectionSection === "register" ? "subtab-button active" : "subtab-button"}
                  onClick={() => {
                    clearStatus();
                    setCollectionSection("register");
                  }}
                >
                  Collection Register
                </button>
                <button
                  type="button"
                  className={collectionSection === "reconciliation" ? "subtab-button active" : "subtab-button"}
                  onClick={() => {
                    clearStatus();
                    setCollectionSection("reconciliation");
                  }}
                >
                  Reconciliation
                </button>
              </div>

              {collectionSection === "entry" ? (
                <form className="modern-form-grid" onSubmit={saveCollection} onKeyDown={handleCollectionFormKeyDown}>
                  <Field label="Student">
                    <SearchableStudentField
                      students={students}
                      value={collectionForm.studentId}
                      onSelect={(studentId) => handleCollectionChange({ target: { name: "studentId", value: studentId } })}
                      placeholder="Type student ID or name"
                    />
                  </Field>
                  <Field label="Academic Year">
                    <select name="academicYear" value={collectionForm.academicYear} onChange={handleCollectionChange}>
                      {academicYearOptions().map((academicYear) => (
                        <option key={academicYear} value={academicYear}>
                          {academicYear}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Month Paid">
                    <select name="monthPaid" value={collectionForm.monthPaid} onChange={handleCollectionChange}>
                      {monthOptions.map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Fee Month">
                    <select name="feeMonth" value={collectionForm.feeMonth} onChange={handleCollectionChange}>
                      {monthOptions.map((month) => (
                        <option key={month} value={month}>
                          {month}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Payment Tenure">
                    <select name="paymentTenure" value={collectionForm.paymentTenure} onChange={handleCollectionChange}>
                      {paymentTenureOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Covered Months" wide>
                    {collectionForm.paymentTenure === "CUSTOM" ? (
                      <div className="chip-grid">
                        {monthOptions.map((month) => (
                          <label key={month} className={coveredMonthsPreview.includes(month) ? "chip-option active" : "chip-option"}>
                            <input
                              type="checkbox"
                              checked={coveredMonthsPreview.includes(month)}
                              onChange={() => toggleCoveredMonth(month)}
                            />
                            <span>{month}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <input value={coveredMonthsPreview.join(", ")} readOnly />
                    )}
                  </Field>
                  <Field label="Total Fee">
                    <input value={selectedStudent ? formatNumber(selectedStudent.totalFee) : ""} readOnly />
                  </Field>
                  <Field label="Payment Mode">
                    <select name="paymentMode" value={collectionForm.paymentMode} onChange={handleCollectionChange}>
                      {paymentModeOptions.map((mode) => (
                        <option key={mode} value={mode}>
                          {mode}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Collected By">
                    <input name="collectedBy" value={collectionForm.collectedBy} onChange={handleCollectionChange} />
                  </Field>
                  <Field label="Sibling Reference (on student record)">
                    <input value={selectedStudent ? selectedStudent.siblingReference || "None on file" : ""} readOnly />
                  </Field>
                  <Field label="Sibling Count (auto-filled, override if needed)">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      name="siblingCount"
                      value={collectionForm.siblingCount}
                      onChange={handleCollectionChange}
                    />
                  </Field>
                  <Field label="Defaulter Type">
                    <input value={collectionPreview.defaulterType} readOnly />
                  </Field>
                  <ExpandableDetailCard
                    title="Class"
                    value={
                      selectedStudent
                        ? `${selectedStudent.standard} • Class Fee ${formatCurrency(selectedStudent.classFee)}`
                        : "Not selected"
                    }
                    open={showClassDetails}
                    onToggle={() => setShowClassDetails((current) => !current)}
                  >
                    <Field label="Class">
                      <input value={selectedStudent?.standard || ""} readOnly />
                    </Field>
                    <Field label="Class Fee">
                      <input value={selectedStudent ? formatNumber(selectedStudent.classFee) : ""} readOnly />
                    </Field>
                    <Field label="Class Fee Fine Date">
                      <input value={displayDate(collectionPreview.classFineDate)} readOnly />
                    </Field>
                    <Field label="Class Fee Paid Date">
                      <input
                        type="date"
                        max={todayString()}
                        name="classRemittedDate"
                        value={collectionForm.classRemittedDate}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Class Fee Delay (Days)">
                      <input value={collectionPreview.classDelayDays} readOnly />
                    </Field>
                    <Field label="Class Paid Amount">
                      <input
                        type="text"
                        inputMode="decimal"
                        name="classRemittedAmount"
                        value={collectionForm.classRemittedAmount}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Class Discount">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="classDiscountAmount"
                        value={collectionForm.classDiscountAmount}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Class Fine Amount">
                      <input value={collectionPreview.classFineAmount} readOnly />
                    </Field>
                    <Field label="Total CF To Be Paid">
                      <input value={collectionPreview.classTotalToBePaid} readOnly />
                    </Field>
                    <Field label="Class Balance To Be Paid">
                      <input value={collectionPreview.classBalanceToBePaid} readOnly />
                    </Field>
                  </ExpandableDetailCard>
                  <ExpandableDetailCard
                    title="Van Status"
                    value={selectedStudent ? (selectedStudent.usesVan ? "Yes" : "No") : "Not selected"}
                    open={showVanDetails}
                    onToggle={() => setShowVanDetails((current) => !current)}
                  >
                    <Field label="Van Fee">
                      <input value={selectedStudent ? formatNumber(selectedStudent.vanFee) : ""} readOnly />
                    </Field>
                    <Field label="Van Fee Fine Date">
                      <input value={collectionPreview.vanFineDate} readOnly />
                    </Field>
                    <Field label="Van Paid Date">
                      <input type="date" name="vanRemittedDate" value={collectionForm.vanRemittedDate} onChange={handleCollectionChange} />
                    </Field>
                    <Field label="Van Fee Delay (Days)">
                      <input value={collectionPreview.vanDelayDays} readOnly />
                    </Field>
                    <Field label="Van Paid Amount">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="vanRemittedAmount"
                        value={collectionForm.vanRemittedAmount}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Van Discount">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="vanDiscountAmount"
                        value={collectionForm.vanDiscountAmount}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Van Fine Amount">
                      <input value={collectionPreview.vanFineAmount} readOnly />
                    </Field>
                    <Field label="Van Total To Be Paid">
                      <input value={collectionPreview.vanTotalToBePaid} readOnly />
                    </Field>
                    <Field label="Van Balance To Be Paid">
                      <input value={collectionPreview.vanBalanceToBePaid} readOnly />
                    </Field>
                  </ExpandableDetailCard>
                  <ExpandableDetailCard
                    title="Pending & Advance"
                    value={collectionPreview.advanceBalance || "0"}
                    open={showPendingDetails}
                    onToggle={() => setShowPendingDetails((current) => !current)}
                  >
                    <Field label="Fee Pending (Current Academic Yr) Cumulative">
                      <input value={collectionPreview.currentYearCumulativePending} readOnly />
                    </Field>
                    <Field label="Opening Balance Previous Year">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="openingBalancePreviousYear"
                        value={collectionForm.openingBalancePreviousYear}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Total Pending">
                      <input value={collectionPreview.totalPending} readOnly />
                    </Field>
                    <Field label="Pending C-Yr Paid Amount">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="pendingCurrentYearPaidAmount"
                        value={collectionForm.pendingCurrentYearPaidAmount}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Pending C-Yr Paid Date">
                      <input
                        type="date"
                        name="pendingCurrentYearPaidDate"
                        value={collectionForm.pendingCurrentYearPaidDate}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Pending P-Yr Paid Amount">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="pendingPreviousYearPaidAmount"
                        value={collectionForm.pendingPreviousYearPaidAmount}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Pending P-Yr Paid Date">
                      <input
                        type="date"
                        name="pendingPreviousYearPaidDate"
                        value={collectionForm.pendingPreviousYearPaidDate}
                        onChange={handleCollectionChange}
                      />
                    </Field>
                    <Field label="Total To Be Paid">
                      <input value={collectionPreview.totalToBePaid} readOnly />
                    </Field>
                    <Field label="Total Paid">
                      <input value={collectionPreview.totalPaid} readOnly />
                    </Field>
                    <Field label="Payment Date (when parent paid)">
                      <input type="date" name="paymentDate" value={collectionForm.paymentDate} onChange={handleCollectionChange} />
                    </Field>
                    <Field label="Receipt Entry Date (when receipt is issued)">
                      <input type="date" name="receiptEntryDate" value={collectionForm.receiptEntryDate} onChange={handleCollectionChange} />
                    </Field>
                    <Field label="Fee Pending (Current Academic Yr)">
                      <input value={collectionPreview.currentYearPending} readOnly />
                    </Field>
                    <Field label="Opening Balance (Previous AC Yr)">
                      <input value={collectionPreview.previousYearPending} readOnly />
                    </Field>
                    <Field label="Advance/Balance">
                      <input value={collectionPreview.advanceBalance} readOnly />
                    </Field>
                  </ExpandableDetailCard>
                  <Field label="Discount Remarks" wide>
                    <textarea
                      name="discountRemarks"
                      rows="2"
                      value={collectionForm.discountRemarks}
                      onChange={handleCollectionChange}
                      placeholder="Reason for discount approval"
                    />
                  </Field>
                  <Field label="Remarks" wide>
                    <textarea name="remarks" rows="3" value={collectionForm.remarks} onChange={handleCollectionChange} />
                  </Field>
                  <div className="form-actions wide">
                    <button type="submit" className="primary-button" disabled={busy}>
                      {busy ? "Working..." : "Save collection"}
                    </button>
                  </div>
                </form>
              ) : collectionSection === "register" ? (
                <PaginatedDataTable
                  columns={["Receipt No", "Status", "Payment Date", "Receipt Entry Date", "Academic Year", "Student", "Tenure", "Covered Months", "Month", "Class Fee", "Class Discount", "Class Fee Paid", "Van Discount", "Van Fee Paid", "Total Paid", "Advance / Balance", "Actions"]}
                  rows={collectionRegisterRows}
                  emptyText="No collection entries found."
                  page={collectionRegisterPage}
                  pageSize={collectionRegisterPageSize}
                  onPageChange={setCollectionRegisterPage}
                  onPageSizeChange={(size) => {
                    setCollectionRegisterPageSize(size);
                    setCollectionRegisterPage(1);
                  }}
                  extraControls={
                    <label className="table-search-control">
                      <span>Receipt No</span>
                      <input
                        type="search"
                        value={receiptSearch}
                        onChange={(event) => {
                          setReceiptSearch(event.target.value);
                          setCollectionRegisterPage(1);
                        }}
                        placeholder="Search receipt number"
                      />
                    </label>
                  }
                />
              ) : (
                <div className="modern-form-grid">
                  <Field label="Student">
                    <SearchableStudentField
                      students={students}
                      value={reconciliationForm.studentId}
                      onSelect={(studentId) => handleReconciliationChange({ target: { name: "studentId", value: studentId } })}
                      placeholder="Type student ID or name"
                    />
                  </Field>
                  <Field label="Latest Collection Month">
                    <input value={selectedReconciliationCollection?.feeMonth || ""} readOnly />
                  </Field>
                  <Field label="First 3 Months Reconciliation">
                    <input value={reconciliationSummary.reconFirstTerm} readOnly />
                  </Field>
                  <Field label="First 6 Months Reconciliation">
                    <input value={reconciliationSummary.reconSecondTerm} readOnly />
                  </Field>
                  <Field label="First 9 Months Reconciliation">
                    <input value={reconciliationSummary.reconThirdTerm} readOnly />
                  </Field>
                  <Field label="Till March End Reconciliation">
                    <input value={reconciliationSummary.reconMarchEnd} readOnly />
                  </Field>
                  <Field label="Source">
                    <input
                      value={
                        selectedReconciliationCollection
                          ? `${selectedReconciliationCollection.receiptEntryDate || "-"} / ${reconciliationSummary.sourceLabel}`
                          : reconciliationSummary.sourceLabel
                      }
                      readOnly
                    />
                  </Field>
                </div>
              )}
            </Panel>
          </section>
        ) : null}

        {activeTab === "bulk-upload" ? (
          <section className="view-panel">
            <Panel title="Bulk File Upload" subtitle="Import the SEMS workbook from a dedicated upload screen.">
              <div className="upload-panel">
                <div>
                  <h3>Import Excel Workbook</h3>
                  <p>Load the SEMS fee workbook into PostgreSQL and refresh all student, dashboard, and collection data.</p>
                </div>
                <form className="upload-form" onSubmit={importWorkbook}>
                  <input
                    type="file"
                    accept=".xlsx"
                    onChange={(event) => setImportFile(event.target.files?.[0] || null)}
                  />
                  <button type="submit" className="primary-button" disabled={busy}>
                    {busy ? "Working..." : "Import workbook"}
                  </button>
                </form>
              </div>
            </Panel>
          </section>
        ) : null}

        {loading ? <div className="loading-state">Loading dashboard...</div> : null}
      </main>
    </div>
  );
}

function ParentWorkspace({ session, onLogout }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await fetch(`${PARENT_DASHBOARD_API}?email=${encodeURIComponent(session.email || "")}`);

        if (!response.ok) {
          throw new Error(await readError(response, "Unable to load the parent dashboard."));
        }

        setDashboard(await response.json());
      } catch (loadError) {
        setError(loadError.message || "Unable to load the parent dashboard.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [session.email]);

  return (
    <div className="workspace-shell">
      <div className="aurora-bg aurora-one" />
      <div className="aurora-bg aurora-two" />

      <main className="workspace-page">
        <section className="dashboard-hero parent-hero">
          <div className="dashboard-hero-copy">
            <p className="eyebrow">Parent portal</p>
            <h1>{session.displayName}'s family dashboard preview.</h1>
            <p className="lead">{session.summary}</p>
          </div>
          <div className="dashboard-actions">
            <button type="button" className="ghost-button" onClick={onLogout}>
              Sign out
            </button>
          </div>
        </section>

        <section className="view-panel">
          <Panel
            title="Parent Fee Dashboard"
            subtitle="Parents can see the latest pending amount and the most recent delayed-payment SMS status here."
          >
            {loading ? <div className="loading-state">Loading parent dashboard...</div> : null}
            {error ? <p className="status error">{error}</p> : null}
            {dashboard ? (
              <>
                <div className="stats-row">
                  <StatCard label="Student" value={dashboard.studentName || "-"} />
                  <StatCard label="Pending month" value={dashboard.feeMonth || "-"} />
                  <StatCard label="Outstanding" value={formatCurrency(dashboard.totalOutstanding)} />
                  <StatCard label="SMS status" value={dashboard.smsStatus || "Not triggered"} />
                </div>
                <div className="content-grid">
                  <InfoCard
                    title="Amount pending"
                    text={
                      dashboard.needsAttention
                        ? `Class pending ${formatCurrency(dashboard.classPending)}, van pending ${formatCurrency(dashboard.vanPending)}, total outstanding ${formatCurrency(dashboard.totalOutstanding)}.`
                        : "No delayed fee is pending for the latest recorded month."
                    }
                  />
                  <InfoCard
                    title="Parent contact"
                    text={`${dashboard.parentName || "Parent"} • ${dashboard.parentMobile || "No mobile number saved yet"}`}
                  />
                  <InfoCard
                    title="SMS alert message"
                    text={dashboard.smsMessage || "No alert has been generated yet."}
                  />
                  <InfoCard
                    title="Fee status"
                    text={`Defaulter type: ${dashboard.defaulterType || "green"}${dashboard.smsTriggeredAt ? ` • Last alert ${new Date(dashboard.smsTriggeredAt).toLocaleString("en-IN")}` : ""}`}
                  />
                </div>
              </>
            ) : (
              <div className="content-grid single-column">
                <InfoCard
                  title="Link student details"
                  text="Once the admin maps parent details to the student and collection data exists, this dashboard will show the live pending amount and alert status."
                />
              </div>
            )}
            <div className="content-grid single-column">
              <InfoCard
                title="Student snapshot"
                text="Attendance, fee reminders, transport details, homework, and report cards can continue to grow from this parent dashboard."
              />
              <InfoCard
                title="Communication layer"
                text="The delayed-payment alert path is now prepared in the backend so a real SMS gateway can be plugged in later without changing the UI flow."
              />
            </div>
          </Panel>
        </section>
      </main>
    </div>
  );
}

function MetricTile({ label, value }) {
  return (
    <article className="metric-tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function StatCard({ label, value }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

function Panel({ title, subtitle, actions, children }) {
  return (
    <section className="panel-card">
      <div className="panel-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        {actions || null}
      </div>
      {children}
    </section>
  );
}

function PanelActions({ onExcel, onPdf }) {
  return (
    <div className="panel-actions">
      <button type="button" className="secondary-button compact export-button" onClick={onExcel}>
        Excel
      </button>
      <button type="button" className="secondary-button compact export-button" onClick={onPdf}>
        PDF
      </button>
    </div>
  );
}

function Field({ label, children, wide = false }) {
  return (
    <label className={wide ? "field wide" : "field"}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function SearchableStudentField({ students, value, onSelect, placeholder }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const selectedStudent = useMemo(
    () => students.find((student) => String(student.id) === String(value)) || null,
    [students, value]
  );

  useEffect(() => {
    setQuery(selectedStudent ? studentLabel(selectedStudent) : "");
  }, [selectedStudent]);

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) {
      return students.slice(0, 8);
    }
    return students
      .filter((student) => studentLabel(student).toLowerCase().includes(normalizedQuery))
      .slice(0, 8);
  }, [students, query]);

  return (
    <div className="search-field">
      <input
        type="text"
        value={query}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 120);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          if (selectedStudent && studentLabel(selectedStudent) !== event.target.value) {
            onSelect("");
          }
        }}
      />
      {open ? (
        <div className="search-results" onMouseDown={(event) => event.preventDefault()}>
          {filteredStudents.length ? (
            filteredStudents.map((student) => (
              <button
                key={student.id}
                type="button"
                className="search-result-item"
                onClick={() => {
                  onSelect(String(student.id));
                  setQuery(studentLabel(student));
                  setOpen(false);
                }}
              >
                {studentLabel(student)}
              </button>
            ))
          ) : (
            <div className="search-empty">No students found</div>
          )}
        </div>
      ) : null}
      <input type="hidden" value={value} />
    </div>
  );
}

function DataTable({ columns, rows, emptyText, compact = false }) {
  return (
    <div className={compact ? "table-shell compact" : "table-shell"}>
      <table className={compact ? "modern-table compact" : "modern-table"}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? (
            rows.map((row, rowIndex) => (
              <tr key={`row-${rowIndex}`}>
                {row.map((value, cellIndex) => (
                  <td key={`cell-${rowIndex}-${cellIndex}`}>{value}</td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={columns.length} className="empty-cell">
                {emptyText}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function PaginatedDataTable({ columns, rows, emptyText, page, pageSize, onPageChange, onPageSizeChange, compact = false, extraControls = null }) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const visibleRows = rows.slice(startIndex, startIndex + pageSize);

  return (
    <div className="paginated-table">
      <div className="table-toolbar">
        <div className="table-toolbar-start">{extraControls}</div>
        <label className="page-size-control">
          <span>Rows per page</span>
          <select value={pageSize} onChange={(event) => onPageSizeChange(Number(event.target.value))}>
            {pageSizeOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <div className="table-pagination">
          <span>
            {rows.length ? `${startIndex + 1}-${Math.min(startIndex + pageSize, rows.length)} of ${rows.length}` : "0 of 0"}
          </span>
          <button type="button" className="secondary-button compact" disabled={currentPage === 1} onClick={() => onPageChange(currentPage - 1)}>
            Previous
          </button>
          <span>
            Page {currentPage} / {totalPages}
          </span>
          <button
            type="button"
            className="secondary-button compact"
            disabled={currentPage === totalPages}
            onClick={() => onPageChange(currentPage + 1)}
          >
            Next
          </button>
        </div>
      </div>
      <DataTable columns={columns} rows={visibleRows} emptyText={emptyText} compact={compact} />
    </div>
  );
}

function ExpandableDetailCard({ title, value, open, onToggle, children }) {
  return (
    <section className={`detail-card wide${open ? " open" : ""}`}>
      <button type="button" className="detail-toggle-button" onClick={onToggle} aria-expanded={open}>
        <span className="detail-toggle-copy">
          <span className="detail-toggle-label">{title}</span>
          <strong>{value}</strong>
        </span>
        <span className="detail-toggle-icon" aria-hidden="true">
          {open ? "-" : "+"}
        </span>
      </button>
      {open ? <div className="detail-grid">{children}</div> : null}
    </section>
  );
}

function InfoCard({ title, text }) {
  return (
    <article className="info-card">
      <h3>{title}</h3>
      <p>{text}</p>
    </article>
  );
}

function formatCurrency(value) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(amount);
}

function formatPlainAmount(value) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(Number(value || 0));
}

function todayString() {
  return new Date().toISOString().slice(0, 10);
}

function isValidNonNegativeNumber(value) {
  const trimmed = String(value).trim();
  if (trimmed === "") {
    return false;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0;
}

function moneyFieldValue(value) {
  return formatNumber(value);
}

function studentLabel(student) {
  return `${student.studentCode} - ${student.studentName}`;
}

function displayDate(value) {
  if (!value) {
    return "";
  }
  return value;
}

function currentAcademicYear(today = new Date()) {
  const year = today.getFullYear();
  const month = today.getMonth();
  const startYear = month >= 5 ? year : year - 1;
  const endYearShort = String(startYear + 1).slice(-2);
  return `${startYear}-${endYearShort}`;
}

function formatNumber(value) {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? amount.toFixed(2).replace(/\.00$/, "") : "0";
}

function buildReconciliationSummary(collections, studentId) {
  if (!studentId) {
    return {
      reconFirstTerm: "",
      reconSecondTerm: "",
      reconThirdTerm: "",
      reconMarchEnd: "",
      sourceLabel: ""
    };
  }

  const matchingCollections = collections.filter((item) => String(item.studentId) === String(studentId));
  const studentCollections = [...matchingCollections].sort((left, right) => compareMonthNames(left.monthPaid, right.monthPaid));

  if (!studentCollections.length) {
    return {
      reconFirstTerm: "",
      reconSecondTerm: "",
      reconThirdTerm: "",
      reconMarchEnd: "",
      sourceLabel: "No collection data"
    };
  }

  const latestImported = matchingCollections
    .find((item) => item.reconFirstTerm != null || item.reconSecondTerm != null || item.reconThirdTerm != null || item.reconApril != null);

  const derived = {
    reconFirstTerm: calculateReconciliationAmount(studentCollections, 3),
    reconSecondTerm: calculateReconciliationAmount(studentCollections, 6),
    reconThirdTerm: calculateReconciliationAmount(studentCollections, 9),
    reconMarchEnd: calculateReconciliationAmount(studentCollections, 10)
  };

  return {
    reconFirstTerm: formatNumber(latestImported?.reconFirstTerm ?? derived.reconFirstTerm),
    reconSecondTerm: formatNumber(latestImported?.reconSecondTerm ?? derived.reconSecondTerm),
    reconThirdTerm: formatNumber(latestImported?.reconThirdTerm ?? derived.reconThirdTerm),
    reconMarchEnd: formatNumber(latestImported?.reconApril ?? derived.reconMarchEnd),
    sourceLabel: latestImported ? "Imported workbook formula" : "Derived from collection history"
  };
}

function calculateReconciliationAmount(collections, monthLimit) {
  return collections
    .filter((item) => {
      const monthIndex = academicMonthIndex(item.monthPaid);
      return monthIndex >= 0 && monthIndex < monthLimit;
    })
    .reduce(
      (total, item) =>
        total +
        Number(item.classRemittedAmount || 0) +
        Number(item.vanRemittedAmount || 0) +
        Number(item.pendingCurrentYearPaidAmount || 0) +
        Number(item.pendingPreviousYearPaidAmount || 0),
      0
    );
}

function nullableNumber(value) {
  return value === "" ? null : Number(value);
}

function compareClassNames(left, right, classNames = defaultClassOrder) {
  const leftIndex = classNames.indexOf(normalizeClassName(left));
  const rightIndex = classNames.indexOf(normalizeClassName(right));

  if (leftIndex >= 0 && rightIndex >= 0) {
    return leftIndex - rightIndex;
  }
  if (leftIndex >= 0) {
    return -1;
  }
  if (rightIndex >= 0) {
    return 1;
  }
  return String(left || "").localeCompare(String(right || ""));
}

function academicMonthIndex(value) {
  return monthOptions.indexOf(normalizeMonthName(value));
}

function compareMonthNames(left, right) {
  return academicMonthIndex(left) - academicMonthIndex(right);
}

function normalizeMonthName(value) {
  const normalized = String(value || "").trim().toLowerCase();
  const matched = monthOptions.find((month) => month.toLowerCase() === normalized);
  return matched || "";
}

function shortMonthLabel(value) {
  const normalized = normalizeMonthName(value);
  return normalized ? normalized.slice(0, 3) : String(value || "").slice(0, 3);
}

function normalizeClassName(value) {
  const normalized = String(value || "").trim().replace(/\./g, "").toUpperCase();
  const aliases = {
    PLAY: "Play",
    LKG: "LKG",
    UKG: "UKG",
    I: "I",
    II: "II",
    III: "III",
    IV: "IV",
    V: "V",
    VI: "VI",
    VII: "VII"
  };
  return aliases[normalized] || normalized;
}

let emblemCachePromise;

async function loadEmblemAsset() {
  if (!emblemCachePromise) {
    emblemCachePromise = fetch(emblemPath)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to load school emblem.");
        }
        return response.blob();
      })
      .then(async (blob) => ({
        buffer: await blob.arrayBuffer(),
        dataUrl: await blobToDataUrl(blob)
      }));
  }
  return emblemCachePromise;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Unable to read school emblem."));
    reader.readAsDataURL(blob);
  });
}

function triggerDownload(buffer, filename, mimeType) {
  const blob = new Blob([buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function stringifyCell(value) {
  if (typeof value === "string" || typeof value === "number") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => stringifyCell(item)).join(" ");
  }
  if (value?.props?.children) {
    return stringifyCell(value.props.children);
  }
  return String(value ?? "");
}

function exportCellValue(value) {
  const text = String(stringifyCell(value) ?? "");
  return text.replace(/₹\s*/g, "");
}

function slugify(value) {
  return String(value || "report")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function estimateColumnWidth(header, rows, index) {
  const longestCell = rows.reduce(
    (longest, row) => Math.max(longest, String(stringifyCell(row[index])).length),
    String(header).length
  );
  return Math.min(32, longestCell + 4);
}

function thinBorder() {
  return {
    top: { style: "thin", color: { argb: "D7E3F4" } },
    left: { style: "thin", color: { argb: "D7E3F4" } },
    bottom: { style: "thin", color: { argb: "D7E3F4" } },
    right: { style: "thin", color: { argb: "D7E3F4" } }
  };
}

function columnLetter(index) {
  let current = index;
  let result = "";
  while (current > 0) {
    const remainder = (current - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    current = Math.floor((current - 1) / 26);
  }
  return result || "A";
}

function clearWorksheetArea(worksheet, startRow, startCol, endRow, endCol) {
  for (let rowIndex = startRow; rowIndex <= endRow; rowIndex += 1) {
    for (let colIndex = startCol; colIndex <= endCol; colIndex += 1) {
      const cell = worksheet.getRow(rowIndex).getCell(colIndex);
      cell.border = {};
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFFFFF" }
      };
    }
  }
}

function buildCollectionPreview(form, student) {
  const coveredMonths = resolveCoveredMonths(form.paymentTenure, form.feeMonth, form.coveredMonths);
  const effectiveCoveredMonths = coveredMonths.length ? coveredMonths : [normalizeMonthName(form.feeMonth) || "June"];
  const applicableVanMonths = effectiveCoveredMonths.filter((month) => isVanApplicableForMonth(student, month));
  const classFee = Number(student?.classFee || 0) * effectiveCoveredMonths.length;
  const vanFee = Number(student?.vanFee || 0) * applicableVanMonths.length;
  const receiptDate = form.receiptEntryDate || new Date().toISOString().slice(0, 10);
  const referenceDate = buildReferenceDate(effectiveCoveredMonths[0], receiptDate);
  const monthEndDay = new Date(referenceDate.year, referenceDate.month, 0).getDate();
  const vanFineDate = toDateString(referenceDate.year, referenceDate.month, monthEndDay);
  const classFineDate = toDateString(referenceDate.year, referenceDate.month, monthEndDay);
  const vanDelayDays = computeMaxDelayForMonths(applicableVanMonths, form.vanRemittedDate, receiptDate);
  const classDelayDays = computeMaxDelayForMonths(effectiveCoveredMonths, form.classRemittedDate, receiptDate);
  const vanFineAmount = applicableVanMonths.reduce(
    (total, month) => total + computeFine(computeDelayForMonth(month, form.vanRemittedDate, receiptDate), 5, 15),
    0
  );
  const classFineAmount = effectiveCoveredMonths.reduce(
    (total, month) => total + computeFine(computeDelayForMonth(month, form.classRemittedDate, receiptDate), 1, 5),
    0
  );
  const vanRemittedAmount = Number(form.vanRemittedAmount || 0);
  const classRemittedAmount = Number(form.classRemittedAmount || 0);
  const rawVanDiscountAmount = Number(form.vanDiscountAmount || 0);
  const rawClassDiscountAmount = Number(form.classDiscountAmount || 0);
  const openingBalancePreviousYear = Number(form.openingBalancePreviousYear || 0);
  const pendingCurrentYearPaidAmount = Number(form.pendingCurrentYearPaidAmount || 0);
  const pendingPreviousYearPaidAmount = Number(form.pendingPreviousYearPaidAmount || 0);
  const vanDiscountAmount = Math.min(rawVanDiscountAmount, vanFee + vanFineAmount);
  const classDiscountAmount = Math.min(rawClassDiscountAmount, classFee + classFineAmount);
  const vanTotalToBePaid = vanFee + vanFineAmount - vanDiscountAmount;
  const classTotalToBePaid = classFee + classFineAmount - classDiscountAmount;
  const vanBalanceToBePaid = vanTotalToBePaid - vanRemittedAmount;
  const classBalanceToBePaid = classTotalToBePaid - classRemittedAmount;
  const currentYearCumulativePending = vanBalanceToBePaid + classBalanceToBePaid;
  const totalPending = currentYearCumulativePending + openingBalancePreviousYear;
  const totalPaid = pendingCurrentYearPaidAmount + pendingPreviousYearPaidAmount + vanRemittedAmount + classRemittedAmount;
  const currentYearPending = currentYearCumulativePending - pendingCurrentYearPaidAmount;
  const previousYearPending = openingBalancePreviousYear - pendingPreviousYearPaidAmount;
  const advanceBalance = totalPending - (pendingCurrentYearPaidAmount + pendingPreviousYearPaidAmount);
  const hasPendingForMonth = currentYearCumulativePending > 0;
  const isVanLate = applicableVanMonths.length > 0 && Boolean(form.vanRemittedDate) && vanDelayDays > 0;
  const isClassLate = Boolean(form.classRemittedDate) && classDelayDays > 0;
  const defaulterType = hasPendingForMonth ? "red" : isVanLate || isClassLate ? "amber" : "green";

  return {
    defaulterType,
    coveredMonths: effectiveCoveredMonths,
    vanFineDate,
    vanDelayDays,
    vanFineAmount: formatNumber(vanFineAmount),
    vanDiscountAmount: formatNumber(vanDiscountAmount),
    vanTotalToBePaid: formatNumber(vanTotalToBePaid),
    vanBalanceToBePaid: formatNumber(vanBalanceToBePaid),
    classFineDate,
    classDelayDays,
    classFineAmount: formatNumber(classFineAmount),
    classDiscountAmount: formatNumber(classDiscountAmount),
    classTotalToBePaid: formatNumber(classTotalToBePaid),
    classBalanceToBePaid: formatNumber(classBalanceToBePaid),
    currentYearCumulativePending: formatNumber(currentYearCumulativePending),
    totalPending: formatNumber(totalPending),
    totalToBePaid: formatNumber(totalPending),
    totalPaid: formatNumber(totalPaid),
    currentYearPending: formatNumber(currentYearPending),
    previousYearPending: formatNumber(previousYearPending),
    advanceBalance: formatNumber(advanceBalance)
  };
}

function buildReferenceDate(monthPaid, receiptDate) {
  const academicIndex = monthOptions.indexOf(monthPaid || "June");
  const base = new Date(receiptDate);
  const currentYear = base.getFullYear();
  const month = academicIndex >= 0 ? ((academicIndex + 5) % 12) + 1 : base.getMonth() + 1;
  const year = academicIndex >= 7 ? currentYear + 1 : currentYear;
  return { year, month };
}

function toDateString(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function computeDelay(dueDate, paidDate) {
  if (!paidDate) {
    return 0;
  }
  const due = new Date(dueDate);
  const paid = new Date(paidDate);
  const diff = Math.floor((paid - due) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

function computeFine(delayDays, lowThreshold, highThreshold) {
  if (delayDays > highThreshold) {
    return 100;
  }
  if (delayDays > lowThreshold) {
    return 50;
  }
  return 0;
}

function resolveCoveredMonths(paymentTenure, feeMonth, selectedMonths = []) {
  const normalizedFeeMonth = normalizeMonthName(feeMonth) || "June";
  switch (paymentTenure) {
    case "HALF_YEARLY":
      return sequenceMonthsFrom(normalizedFeeMonth, 6);
    case "YEARLY":
      return sequenceMonthsFrom(normalizedFeeMonth, 12);
    case "CUSTOM":
      return [...selectedMonths]
        .map((month) => normalizeMonthName(month))
        .filter(Boolean)
        .sort(compareMonthNames);
    default:
      return [normalizedFeeMonth];
  }
}

function sequenceMonthsFrom(startMonth, count) {
  const startIndex = monthOptions.indexOf(normalizeMonthName(startMonth));
  if (startIndex < 0 || count <= 0) {
    return [];
  }
  return Array.from({ length: count }, (_, index) => monthOptions[(startIndex + index) % monthOptions.length]);
}

function isVanApplicableForMonth(student, month) {
  if (!student?.usesVan) {
    return false;
  }
  if (!student?.vanDiscontinuedFromMonth) {
    return true;
  }
  return academicMonthIndex(month) < academicMonthIndex(student.vanDiscontinuedFromMonth);
}

function computeDelayForMonth(month, paidDate, receiptDate) {
  if (!paidDate) {
    return 0;
  }
  const referenceDate = buildReferenceDate(month, receiptDate);
  const monthEndDay = new Date(referenceDate.year, referenceDate.month, 0).getDate();
  return computeDelay(toDateString(referenceDate.year, referenceDate.month, monthEndDay), paidDate);
}

function computeMaxDelayForMonths(months, paidDate, receiptDate) {
  return months.reduce((maxDelay, month) => Math.max(maxDelay, computeDelayForMonth(month, paidDate, receiptDate)), 0);
}

function paymentTenureLabel(value) {
  return paymentTenureOptions.find((option) => option.value === value)?.label || "Monthly";
}

async function readError(response, fallback) {
  try {
    const data = await response.json();
    return data.message || fallback;
  } catch {
    return fallback;
  }
}

export default App;
