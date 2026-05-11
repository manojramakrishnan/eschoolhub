import { useEffect, useMemo, useState } from "react";
import ExcelJS from "exceljs";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const LOGIN_API = "/api/auth/login";
const ACCOUNTS_API = "/api/auth/accounts";
const DASHBOARD_API = "/api/dashboard";
const STUDENTS_API = "/api/students";
const COLLECTIONS_API = "/api/collections";
const IMPORT_API = "/api/import/workbook";

const roleOptions = [
  { id: "ADMIN", label: "Admin Portal", badge: "Operations Suite" },
  { id: "PARENT", label: "Parent Portal", badge: "Family Access" }
];

const adminTabs = [
  { id: "dashboard", label: "Dashboard View", caption: "Synopsis and status" },
  { id: "students", label: "Student Fee Information", caption: "Fee master and student setup" },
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

const classOrder = ["Play", "LKG", "UKG", "I", "II", "III", "IV", "V", "VI", "VII"];
const pageSizeOptions = [10, 20, 50, 100];
const emblemPath = "/school-emblem.png";

const seededAccounts = [
  { role: "ADMIN", email: "admin@auroraschool.edu", password: "Admin@123" },
  { role: "PARENT", email: "parent@auroraschool.edu", password: "Parent@123" }
];

const initialLoginForm = {
  role: "ADMIN",
  email: "admin@auroraschool.edu",
  password: "Admin@123"
};

const initialStudentForm = {
  admissionNo: "",
  studentCode: "",
  studentName: "",
  standard: "",
  usesVan: false,
  gender: "",
  siblingReference: "",
  boardingPoint: "",
  classFee: "",
  vanFee: ""
};

const initialCollectionForm = {
  studentId: "",
  academicYear: "",
  monthPaid: "June",
  feeMonth: "June",
  siblingCount: 0,
  defaulterType: "",
  paymentMode: "Office",
  vanRemittedDate: "",
  vanRemittedAmount: "0",
  classRemittedDate: "",
  classRemittedAmount: "0",
  openingBalancePreviousYear: "0",
  pendingCurrentYearPaidAmount: "0",
  pendingCurrentYearPaidDate: "",
  pendingPreviousYearPaidAmount: "0",
  pendingPreviousYearPaidDate: "",
  receiptEntryDate: "",
  remarks: "",
  reconFirstTerm: "",
  reconSecondTerm: "",
  reconThirdTerm: "",
  reconApril: ""
};

const experienceCards = [
  {
    title: "Admin login with real workflow",
    description: "Admins land directly into the four-tab SEMS workspace with dashboard, fee master, collections, and upload."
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
  const [accounts, setAccounts] = useState([]);
  const [session, setSession] = useState(null);
  const [screen, setScreen] = useState("login");

  useEffect(() => {
    loadAccounts();
  }, []);

  useEffect(() => {
    const preset = seededAccounts.find((account) => account.role === form.role);

    if (preset) {
      setForm((current) => ({
        ...current,
        email: preset.email,
        password: preset.password
      }));
    }
  }, [form.role]);

  const loadAccounts = async () => {
    try {
      const response = await fetch(ACCOUNTS_API);

      if (!response.ok) {
        throw new Error("Unable to load starter accounts.");
      }

      setAccounts(await response.json());
    } catch (loadError) {
      setError(loadError.message || "Unable to load starter accounts.");
    }
  };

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
        summary: payload.summary || ""
      };

      setSession(nextSession);
      setScreen(resolvedRole === "ADMIN" ? "admin" : "parent");
      setMessage(`Welcome back, ${nextSession.displayName}.`);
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
  const roleAccounts = accounts.filter((account) => account.role === form.role);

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
              Sign in as an administrator to open the original four-tab SEMS workspace in a more polished interface,
              or use the parent portal preview for family-facing access.
            </p>

            <div className="hero-metrics">
              <MetricTile label="Admin tabs restored" value="04" />
              <MetricTile label="Seeded accounts" value={String(accounts.length || 2)} />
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
              <span className="chip">Live starter</span>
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
                Email
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="name@school.edu"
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

            <div className="account-list">
              <div className="mini-heading">
                <h3>Starter credentials</h3>
                <span>Seeded from Spring Boot</span>
              </div>

              {roleAccounts.map((account) => (
                <article key={`${account.role}-${account.email}`} className="account-card">
                  <strong>{account.fullName}</strong>
                  <span>{account.email}</span>
                  <code>{account.passwordHint}</code>
                </article>
              ))}
            </div>
          </aside>
        </section>
      </main>
    </div>
  );
}

function AdminWorkspace({ session, onLogout }) {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [studentSection, setStudentSection] = useState("master");
  const [collectionSection, setCollectionSection] = useState("entry");
  const [showClassDetails, setShowClassDetails] = useState(false);
  const [showVanDetails, setShowVanDetails] = useState(false);
  const [dashboard, setDashboard] = useState({
    totalStudents: 0,
    totalCollections: 0,
    totalCollected: 0,
    totalOutstanding: 0,
    classSummaries: [],
    monthSummaries: [],
    pendingStatuses: []
  });
  const [students, setStudents] = useState([]);
  const [collections, setCollections] = useState([]);
  const [studentForm, setStudentForm] = useState(initialStudentForm);
  const [collectionForm, setCollectionForm] = useState(initialCollectionForm);
  const [editingStudentId, setEditingStudentId] = useState(null);
  const [importFile, setImportFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [monthlyPaidPage, setMonthlyPaidPage] = useState(1);
  const [monthlyPaidPageSize, setMonthlyPaidPageSize] = useState(10);
  const [feeStatusPage, setFeeStatusPage] = useState(1);
  const [feeStatusPageSize, setFeeStatusPageSize] = useState(10);
  const [feeMasterPage, setFeeMasterPage] = useState(1);
  const [feeMasterPageSize, setFeeMasterPageSize] = useState(10);
  const [collectionRegisterPage, setCollectionRegisterPage] = useState(1);
  const [collectionRegisterPageSize, setCollectionRegisterPageSize] = useState(10);

  const loadAll = async () => {
    try {
      setLoading(true);
      setError("");

      const [dashboardResponse, studentResponse, collectionResponse] = await Promise.all([
        fetch(DASHBOARD_API),
        fetch(STUDENTS_API),
        fetch(COLLECTIONS_API)
      ]);

      if (!dashboardResponse.ok || !studentResponse.ok || !collectionResponse.ok) {
        throw new Error("Unable to load the student management dashboard.");
      }

      const [dashboardData, studentData, collectionData] = await Promise.all([
        dashboardResponse.json(),
        studentResponse.json(),
        collectionResponse.json()
      ]);

      setDashboard(dashboardData);
      setStudents(studentData);
      setCollections(collectionData);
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

  const pendingAccounts = dashboard.pendingStatuses.filter((item) => Number(item.totalOutstanding) > 0).length;
  const selectedStudent = useMemo(
    () => students.find((student) => String(student.id) === String(collectionForm.studentId)) || null,
    [students, collectionForm.studentId]
  );
  const collectionPreview = useMemo(
    () => buildCollectionPreview(collectionForm, selectedStudent),
    [collectionForm, selectedStudent]
  );
  const monthlyPaidRows = useMemo(
    () =>
      Object.entries(groupedMonthSummary)
        .flatMap(([standard, rows]) => rows.map((row) => [standard, row.month, row.paidCount, row.unpaidCount]))
        .sort((left, right) => compareClassNames(left[0], right[0]) || compareMonthNames(left[1], right[1])),
    [groupedMonthSummary]
  );
  const classSummaryRows = useMemo(
    () =>
      [...dashboard.classSummaries]
        .sort((left, right) => compareClassNames(left.standard, right.standard))
        .map((item) => [item.standard, item.studentCount, formatCurrency(item.monthlyDemand), formatCurrency(item.outstanding)]),
    [dashboard.classSummaries]
  );
  const feeStatusRows = useMemo(
    () =>
      [...dashboard.pendingStatuses]
        .sort((left, right) => compareClassNames(left.standard, right.standard) || left.studentName.localeCompare(right.studentName))
        .map((item) => [
          item.studentName,
          item.standard,
          item.latestFeeMonth || "-",
          formatCurrency(item.currentYearPending),
          formatCurrency(item.previousYearPending),
          formatCurrency(item.totalOutstanding),
          formatCurrency(item.advanceAmount)
        ]),
    [dashboard.pendingStatuses]
  );
  const feeMasterRows = useMemo(
    () =>
      [...students]
        .sort((left, right) => compareClassNames(left.standard, right.standard) || left.studentName.localeCompare(right.studentName))
        .map((student) => [
          student.studentCode,
          student.studentName,
          student.standard,
          student.usesVan ? "Yes" : "No",
          formatCurrency(student.classFee),
          formatCurrency(student.vanFee),
          formatCurrency(student.totalFee),
          <button key={`edit-${student.id}`} type="button" className="inline-link" onClick={() => editStudent(student)}>
            Edit
          </button>
        ]),
    [students]
  );
  const collectionRegisterRows = useMemo(
    () =>
      [...collections].map((item) => [
        item.receiptEntryDate || "-",
        item.studentName,
        item.feeMonth,
        formatCurrency(item.classRemittedAmount),
        formatCurrency(item.vanRemittedAmount),
        formatCurrency(item.totalPaid),
        formatCurrency(item.advanceBalance)
      ]),
    [collections]
  );
  const classSummaryColumns = ["Class", "Students", "Monthly Demand", "Outstanding"];
  const monthlyPaidColumns = ["Class", "Month", "Paid Count", "Pending Count"];
  const feeStatusColumns = ["Student", "Class", "Latest Fee Month", "C-Yr Pending", "P-Yr Pending", "Outstanding", "Advance"];

  const handleStudentChange = ({ target }) => {
    const value = target.type === "checkbox" ? target.checked : target.value;
    setStudentForm((current) => ({ ...current, [target.name]: value }));
  };

  const handleCollectionChange = ({ target }) => {
    if (target.name === "studentId") {
      setShowClassDetails(false);
      setShowVanDetails(false);
    }
    setCollectionForm((current) => ({ ...current, [target.name]: target.value }));
  };

  const saveStudent = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(editingStudentId ? `${STUDENTS_API}/${editingStudentId}` : STUDENTS_API, {
        method: editingStudentId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...studentForm,
          classFee: Number(studentForm.classFee || 0),
          vanFee: Number(studentForm.vanFee || 0)
        })
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Unable to save the student record."));
      }

      setStudentForm(initialStudentForm);
      setEditingStudentId(null);
      setMessage(editingStudentId ? "Student updated." : "Student created.");
      setActiveTab("students");
      setStudentSection("master");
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
      gender: student.gender || "",
      siblingReference: student.siblingReference || "",
      boardingPoint: student.boardingPoint || "",
      classFee: student.classFee,
      vanFee: student.vanFee
    });
    setActiveTab("students");
    setStudentSection("form");
    setMessage("");
    setError("");
  };

  const saveCollection = async (event) => {
    event.preventDefault();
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
          studentId: Number(collectionForm.studentId),
          siblingCount: Number(collectionForm.siblingCount || 0),
          vanRemittedAmount: Number(collectionForm.vanRemittedAmount || 0),
          classRemittedAmount: Number(collectionForm.classRemittedAmount || 0),
          openingBalancePreviousYear: Number(collectionForm.openingBalancePreviousYear || 0),
          pendingCurrentYearPaidAmount: Number(collectionForm.pendingCurrentYearPaidAmount || 0),
          pendingPreviousYearPaidAmount: Number(collectionForm.pendingPreviousYearPaidAmount || 0),
          reconFirstTerm: nullableNumber(collectionForm.reconFirstTerm),
          reconSecondTerm: nullableNumber(collectionForm.reconSecondTerm),
          reconThirdTerm: nullableNumber(collectionForm.reconThirdTerm),
          reconApril: nullableNumber(collectionForm.reconApril),
          vanRemittedDate: collectionForm.vanRemittedDate || null,
          classRemittedDate: collectionForm.classRemittedDate || null,
          pendingCurrentYearPaidDate: collectionForm.pendingCurrentYearPaidDate || null,
          pendingPreviousYearPaidDate: collectionForm.pendingPreviousYearPaidDate || null,
          receiptEntryDate: collectionForm.receiptEntryDate || null
        })
      });

      if (!response.ok) {
        throw new Error(await readError(response, "Unable to save the fee collection entry."));
      }

      setCollectionForm(initialCollectionForm);
      setShowClassDetails(false);
      setShowVanDetails(false);
      setMessage("Fee collection entry saved.");
      setActiveTab("collections");
      setCollectionSection("register");
      await loadAll();
    } catch (saveError) {
      setError(saveError.message || "Unable to save the fee collection entry.");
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

      worksheet.properties.defaultRowHeight = 22;

      if (emblem?.buffer) {
        const imageId = workbook.addImage({ buffer: emblem.buffer, extension: "png" });
        worksheet.addImage(imageId, {
          tl: { col: 0, row: 0 },
          ext: { width: 84, height: 84 }
        });
      }

      worksheet.mergeCells("C1:F2");
      worksheet.getCell("C1").value = title;
      worksheet.getCell("C1").font = { size: 18, bold: true, color: { argb: "102748" } };
      worksheet.getCell("C1").alignment = { vertical: "middle", horizontal: "left" };
      worksheet.getCell("C3").value = `Generated on ${new Date().toLocaleString("en-IN")}`;
      worksheet.getCell("C3").font = { size: 10, color: { argb: "5A6D84" } };

      const headerRowIndex = 6;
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
          cell.value = stringifyCell(value);
          cell.border = thinBorder();
          cell.alignment = { vertical: "middle", horizontal: cellIndex === 0 ? "left" : "center" };
        });
      });

      worksheet.columns = columns.map((column, index) => ({
        header: column,
        key: column,
        width: Math.max(16, estimateColumnWidth(column, rows, index))
      }));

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
        body: rows.map((row) => row.map((value) => stringifyCell(value))),
        styles: { fontSize: 9, cellPadding: 8 },
        headStyles: { fillColor: [24, 78, 167] },
        alternateRowStyles: { fillColor: [245, 248, 252] }
      });

      pdf.save(`${slugify(title)}.pdf`);
    } catch (exportError) {
      setError(exportError.message || `Unable to export ${title} to PDF.`);
    }
  };

  return (
    <div className="workspace-shell">
      <div className="aurora-bg aurora-one" />
      <div className="aurora-bg aurora-two" />

      <main className="workspace-page">
        <section className="dashboard-hero">
          <div className="dashboard-hero-copy">
            <p className="eyebrow">Admin workspace</p>
            <h1>SEMS dashboard with the original four functional tabs, redesigned for a cleaner modern workflow.</h1>
            <p className="lead">
              Signed in as {session.displayName}. The business rules and tab structure stay the same, while the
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

        {error ? <div className="alert error">{error}</div> : null}
        {message ? <div className="alert success">{message}</div> : null}

        <nav className="modern-tab-bar" aria-label="Application sections">
          {adminTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={activeTab === tab.id ? "modern-tab active" : "modern-tab"}
              onClick={() => setActiveTab(tab.id)}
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
                subtitle="Total students, monthly fee demand, and outstanding by class."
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
                subtitle="Paid versus pending counts for each class and month in table form."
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
                subtitle="Current-year pending, previous-year pending, outstanding, and advance status by student."
                actions={
                  <PanelActions
                    onExcel={() => exportTableToExcel("Fee Paid Status As Of Today", feeStatusColumns, feeStatusRows)}
                    onPdf={() => exportTableToPdf("Fee Paid Status As Of Today", feeStatusColumns, feeStatusRows)}
                  />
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

        {activeTab === "students" ? (
          <section className="view-panel">
            <Panel title="Student Fee Information" subtitle="Switch between the fee master and the add student form.">
              <div className="subtab-row">
                <button
                  type="button"
                  className={studentSection === "master" ? "subtab-button active" : "subtab-button"}
                  onClick={() => setStudentSection("master")}
                >
                  Fee Master
                </button>
                <button
                  type="button"
                  className={studentSection === "form" ? "subtab-button active" : "subtab-button"}
                  onClick={() => setStudentSection("form")}
                >
                  {editingStudentId ? "Edit Student" : "Add Student"}
                </button>
              </div>

              {studentSection === "master" ? (
                <PaginatedDataTable
                  columns={["Student ID", "Name", "Class", "Van", "Class Fee", "Van Fee", "Total", "Action"]}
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
              ) : (
                <form className="modern-form-grid" onSubmit={saveStudent}>
                  <Field label="Admission No">
                    <input name="admissionNo" value={studentForm.admissionNo} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Student ID">
                    <input name="studentCode" required value={studentForm.studentCode} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Student Name">
                    <input name="studentName" required value={studentForm.studentName} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Class">
                    <input name="standard" required value={studentForm.standard} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Gender">
                    <input name="gender" value={studentForm.gender} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Sibling Reference">
                    <input name="siblingReference" value={studentForm.siblingReference} onChange={handleStudentChange} />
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
                  <Field label="Class Fee">
                    <input type="number" min="0" step="0.01" name="classFee" value={studentForm.classFee} onChange={handleStudentChange} />
                  </Field>
                  <Field label="Van Fee">
                    <input type="number" min="0" step="0.01" name="vanFee" value={studentForm.vanFee} onChange={handleStudentChange} />
                  </Field>
                  <div className="form-actions wide">
                    <button type="submit" className="primary-button" disabled={busy}>
                      {busy ? "Working..." : editingStudentId ? "Update student" : "Save student"}
                    </button>
                    {editingStudentId ? (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          setEditingStudentId(null);
                          setStudentForm(initialStudentForm);
                        }}
                      >
                        Cancel
                      </button>
                    ) : null}
                  </div>
                </form>
              )}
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
                  onClick={() => setCollectionSection("entry")}
                >
                  Record Fee Collection
                </button>
                <button
                  type="button"
                  className={collectionSection === "register" ? "subtab-button active" : "subtab-button"}
                  onClick={() => setCollectionSection("register")}
                >
                  Collection Register
                </button>
              </div>

              {collectionSection === "entry" ? (
                <form className="modern-form-grid" onSubmit={saveCollection}>
                  <Field label="Student">
                    <select name="studentId" required value={collectionForm.studentId} onChange={handleCollectionChange}>
                      <option value="">Select student</option>
                      {students.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.studentCode} - {student.studentName}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Academic Year">
                    <input
                      name="academicYear"
                      value={collectionForm.academicYear}
                      onChange={handleCollectionChange}
                      placeholder="2025-26"
                    />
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
                    <input
                      name="feeMonth"
                      value={collectionForm.feeMonth}
                      onChange={handleCollectionChange}
                      placeholder="June or June-Dec"
                    />
                  </Field>
                  <Field label="Total Fee">
                    <input value={selectedStudent ? formatNumber(selectedStudent.totalFee) : ""} readOnly />
                  </Field>
                  <Field label="Payment Mode">
                    <input name="paymentMode" value={collectionForm.paymentMode} onChange={handleCollectionChange} />
                  </Field>
                  <Field label="Sibling Count">
                    <input type="number" min="0" name="siblingCount" value={collectionForm.siblingCount} onChange={handleCollectionChange} />
                  </Field>
                  <Field label="Defaulter Type">
                    <input value={collectionPreview.defaulterType} readOnly />
                  </Field>
                  <ExpandableDetailCard
                    title="Class"
                    value={selectedStudent?.standard || "Not selected"}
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
                      <input value={collectionPreview.classFineDate} readOnly />
                    </Field>
                    <Field label="Class Paid Date">
                      <input type="date" name="classRemittedDate" value={collectionForm.classRemittedDate} onChange={handleCollectionChange} />
                    </Field>
                    <Field label="Class Fee Delay (Days)">
                      <input value={collectionPreview.classDelayDays} readOnly />
                    </Field>
                    <Field label="Class Paid Amount">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        name="classRemittedAmount"
                        value={collectionForm.classRemittedAmount}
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
                  <Field label="Fee Receipt Entry Date">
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
                  <Field label="Remarks" wide>
                    <textarea name="remarks" rows="3" value={collectionForm.remarks} onChange={handleCollectionChange} />
                  </Field>
                  <Field label="Recon 1st Term">
                    <input type="number" min="0" step="0.01" name="reconFirstTerm" value={collectionForm.reconFirstTerm} onChange={handleCollectionChange} />
                  </Field>
                  <Field label="Recon 2nd Term">
                    <input type="number" min="0" step="0.01" name="reconSecondTerm" value={collectionForm.reconSecondTerm} onChange={handleCollectionChange} />
                  </Field>
                  <Field label="Recon 3rd Term">
                    <input type="number" min="0" step="0.01" name="reconThirdTerm" value={collectionForm.reconThirdTerm} onChange={handleCollectionChange} />
                  </Field>
                  <Field label="Recon April">
                    <input type="number" min="0" step="0.01" name="reconApril" value={collectionForm.reconApril} onChange={handleCollectionChange} />
                  </Field>
                  <div className="form-actions wide">
                    <button type="submit" className="primary-button" disabled={busy}>
                      {busy ? "Working..." : "Save collection"}
                    </button>
                  </div>
                </form>
              ) : (
                <PaginatedDataTable
                  columns={["Date", "Student", "Month", "Class Paid", "Van Paid", "Total Paid", "Advance / Balance"]}
                  rows={collectionRegisterRows}
                  emptyText="No collection entries found."
                  page={collectionRegisterPage}
                  pageSize={collectionRegisterPageSize}
                  onPageChange={setCollectionRegisterPage}
                  onPageSizeChange={(size) => {
                    setCollectionRegisterPageSize(size);
                    setCollectionRegisterPage(1);
                  }}
                />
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
            title="What the parent area can grow into"
            subtitle="This stays lightweight for now while the admin workspace carries the full restored SEMS flow."
          >
            <div className="content-grid single-column">
              <InfoCard
                title="Student snapshot"
                text="Attendance, fee reminders, notices, transport details, homework, and report cards can all sit behind this parent-facing shell."
              />
              <InfoCard
                title="Communication layer"
                text="School announcements, event reminders, and teacher notes can be added here without affecting the admin fee workflow."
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

function DataTable({ columns, rows, emptyText }) {
  return (
    <div className="table-shell">
      <table className="modern-table">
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

function PaginatedDataTable({ columns, rows, emptyText, page, pageSize, onPageChange, onPageSizeChange }) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const visibleRows = rows.slice(startIndex, startIndex + pageSize);

  return (
    <div className="paginated-table">
      <div className="table-toolbar">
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
      <DataTable columns={columns} rows={visibleRows} emptyText={emptyText} />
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

function formatNumber(value) {
  const amount = Number(value || 0);
  return Number.isFinite(amount) ? amount.toFixed(2).replace(/\.00$/, "") : "0";
}

function nullableNumber(value) {
  return value === "" ? null : Number(value);
}

function compareClassNames(left, right) {
  const leftIndex = classOrder.indexOf(normalizeClassName(left));
  const rightIndex = classOrder.indexOf(normalizeClassName(right));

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

function compareMonthNames(left, right) {
  const leftIndex = monthOptions.indexOf(left);
  const rightIndex = monthOptions.indexOf(right);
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

function buildCollectionPreview(form, student) {
  const classFee = Number(student?.classFee || 0);
  const vanFee = student?.usesVan ? Number(student?.vanFee || 0) : 0;
  const receiptDate = form.receiptEntryDate || new Date().toISOString().slice(0, 10);
  const referenceDate = buildReferenceDate(form.monthPaid, receiptDate);
  const vanFineDate = toDateString(referenceDate.year, referenceDate.month, 15);
  const classFineDate = toDateString(referenceDate.year, referenceDate.month, 25);
  const vanDelayDays = computeDelay(vanFineDate, form.vanRemittedDate);
  const classDelayDays = computeDelay(classFineDate, form.classRemittedDate);
  const vanFineAmount = student?.usesVan ? computeFine(vanDelayDays, 5, 15) : 0;
  const classFineAmount = computeFine(classDelayDays, 1, 5);
  const vanRemittedAmount = Number(form.vanRemittedAmount || 0);
  const classRemittedAmount = Number(form.classRemittedAmount || 0);
  const openingBalancePreviousYear = Number(form.openingBalancePreviousYear || 0);
  const pendingCurrentYearPaidAmount = Number(form.pendingCurrentYearPaidAmount || 0);
  const pendingPreviousYearPaidAmount = Number(form.pendingPreviousYearPaidAmount || 0);
  const vanTotalToBePaid = vanFee + vanFineAmount;
  const classTotalToBePaid = classFee + classFineAmount;
  const vanBalanceToBePaid = vanTotalToBePaid - vanRemittedAmount;
  const classBalanceToBePaid = classTotalToBePaid - classRemittedAmount;
  const currentYearCumulativePending = vanBalanceToBePaid + classBalanceToBePaid;
  const totalPending = currentYearCumulativePending + openingBalancePreviousYear;
  const totalPaid = pendingCurrentYearPaidAmount + pendingPreviousYearPaidAmount + vanRemittedAmount + classRemittedAmount;
  const currentYearPending = currentYearCumulativePending - pendingCurrentYearPaidAmount;
  const previousYearPending = openingBalancePreviousYear - pendingPreviousYearPaidAmount;
  const advanceBalance = totalPending - (pendingCurrentYearPaidAmount + pendingPreviousYearPaidAmount);
  const hasPendingForMonth = currentYearCumulativePending > 0;
  const isVanLate = Boolean(student?.usesVan) && Boolean(form.vanRemittedDate) && vanDelayDays > 0;
  const isClassLate = Boolean(form.classRemittedDate) && classDelayDays > 0;
  const defaulterType = hasPendingForMonth ? "red" : isVanLate || isClassLate ? "amber" : "green";

  return {
    defaulterType,
    vanFineDate,
    vanDelayDays,
    vanFineAmount: formatNumber(vanFineAmount),
    vanTotalToBePaid: formatNumber(vanTotalToBePaid),
    vanBalanceToBePaid: formatNumber(vanBalanceToBePaid),
    classFineDate,
    classDelayDays,
    classFineAmount: formatNumber(classFineAmount),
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

async function readError(response, fallback) {
  try {
    const data = await response.json();
    return data.message || fallback;
  } catch {
    return fallback;
  }
}

export default App;
