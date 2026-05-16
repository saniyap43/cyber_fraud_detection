const STORAGE_KEYS = {
  session: "cyberFraud.session",
  reports: "cyberFraud.reports",
  stats: "cyberFraud.urlStats",
  scans: "cyberFraud.scans",
  theme: "cyberFraud.theme"
};

const suspiciousKeywords = ["free", "win", "offer", "urgent", "prize", "bonus", "verify", "gift"];

const awarenessTips = [
  {
    title: "OTP Scams",
    text: "Fraudsters often pretend to be bank staff, delivery agents, or support teams to steal one-time passwords.",
    points: ["Never share OTPs", "Read transaction messages fully", "Reject screen-sharing requests"]
  },
  {
    title: "Banking Fraud",
    text: "Fake KYC updates and cloned banking pages are commonly used to capture card and account details.",
    points: ["Use official bank apps", "Check HTTPS and domain spelling", "Report unauthorized debits immediately"]
  },
  {
    title: "Job Scams",
    text: "Attackers may promise high salaries or work-from-home income in exchange for registration fees.",
    points: ["Avoid upfront payments", "Verify company email domains", "Be cautious of instant hiring claims"]
  },
  {
    title: "Social Media Scams",
    text: "Fake profiles, giveaway links, and emergency payment requests can spread quickly through social platforms.",
    points: ["Confirm identity through another channel", "Avoid shortened unknown links", "Enable two-factor authentication"]
  }
];

let pieChart = null;
let barChart = null;

document.addEventListener("DOMContentLoaded", () => {
  applySavedTheme();

  if (document.body.classList.contains("auth-page")) {
    initLoginPage();
  }

  if (document.body.classList.contains("dashboard-page")) {
    requireSession();
    initDashboardPage();
  }
});

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getReports() {
  return readJson(STORAGE_KEYS.reports, []);
}

function saveReports(reports) {
  writeJson(STORAGE_KEYS.reports, reports);
}

function getStats() {
  return readJson(STORAGE_KEYS.stats, {
    total: 0,
    safe: 0,
    suspicious: 0,
    dangerous: 0
  });
}

function saveStats(stats) {
  writeJson(STORAGE_KEYS.stats, stats);
}

function getScans() {
  return readJson(STORAGE_KEYS.scans, []);
}

function saveScans(scans) {
  writeJson(STORAGE_KEYS.scans, scans);
}

function getSession() {
  return readJson(STORAGE_KEYS.session, null);
}

function initLoginPage() {
  if (getSession()) {
    window.location.href = "dashboard.html";
    return;
  }

  const loginForm = document.getElementById("loginForm");
  const demoFillBtn = document.getElementById("demoFillBtn");

  demoFillBtn.addEventListener("click", () => {
    document.getElementById("loginEmail").value = "analyst@cyberdesk.com";
    document.getElementById("loginPassword").value = "secure123";
    showToast("Demo credentials added", "You can now log in to the dashboard.", "success");
  });

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value.trim();
    const submitButton = loginForm.querySelector(".primary-action");

    if (!email || !email.includes("@")) {
      showToast("Login failed", "Please enter a valid email address.", "danger");
      return;
    }

    if (password.length < 6) {
      showToast("Login failed", "Password must contain at least 6 characters.", "danger");
      return;
    }

    submitButton.classList.add("loading");

    window.setTimeout(() => {
      const name = email.split("@")[0].replace(/[._-]+/g, " ");
      writeJson(STORAGE_KEYS.session, {
        email,
        name: titleCase(name),
        loggedInAt: new Date().toISOString()
      });
      showToast("Login successful", "Redirecting to your security dashboard.", "success");
      window.setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 650);
    }, 650);
  });
}

function requireSession() {
  if (!getSession()) {
    window.location.href = "login.html";
  }
}

function initDashboardPage() {
  seedInitialData();
  bindNavigation();
  bindTopbar();
  bindUrlChecker();
  bindReportTools();
  bindSettings();
  renderAwareness();
  refreshDashboard();
}

function seedInitialData() {
  if (!localStorage.getItem(STORAGE_KEYS.stats)) {
    saveStats({ total: 0, safe: 0, suspicious: 0, dangerous: 0 });
  }

  if (!localStorage.getItem(STORAGE_KEYS.reports)) {
    saveReports([
      {
        id: createId(),
        text: "Fake banking KYC message asking user to verify card details through a shortened link.",
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        status: "Pending"
      },
      {
        id: createId(),
        text: "Social media giveaway page collecting OTPs for a prize claim.",
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        status: "Resolved"
      }
    ]);
  }
}

function bindNavigation() {
  const navItems = document.querySelectorAll(".nav-item");
  const sectionLinks = document.querySelectorAll("[data-section-link]");

  navItems.forEach((item) => {
    item.addEventListener("click", () => showSection(item.dataset.section));
  });

  sectionLinks.forEach((link) => {
    link.addEventListener("click", () => showSection(link.dataset.sectionLink));
  });
}

function showSection(sectionName) {
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.toggle("active", item.dataset.section === sectionName);
  });

  document.querySelectorAll(".page-section").forEach((section) => {
    section.classList.toggle("active", section.dataset.page === sectionName);
  });

  const title = sectionName.charAt(0).toUpperCase() + sectionName.slice(1);
  document.getElementById("pageTitle").textContent = title;
  document.getElementById("sidebar").classList.remove("open");

  if (sectionName === "analytics") {
    renderCharts();
  }
}

function bindTopbar() {
  const session = getSession();
  const profileName = document.getElementById("profileName");
  const profileInitials = document.getElementById("profileInitials");

  profileName.textContent = session?.name || "Analyst";
  profileInitials.textContent = getInitials(session?.name || "Analyst");

  document.getElementById("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEYS.session);
    showToast("Logged out", "Your local session has been cleared.", "success");
    window.setTimeout(() => {
      window.location.href = "login.html";
    }, 500);
  });

  document.getElementById("mobileMenuBtn").addEventListener("click", () => {
    document.getElementById("sidebar").classList.toggle("open");
  });

  document.getElementById("themeToggle").addEventListener("click", toggleTheme);
  document.getElementById("notificationBell").addEventListener("click", () => {
    const pending = getReports().filter((report) => report.status === "Pending").length;
    showToast("Notification center", `${pending} pending report alerts need review.`, pending ? "warning" : "success");
  });
}

function bindUrlChecker() {
  const form = document.getElementById("urlCheckForm");
  const input = document.getElementById("urlInput");
  const scanner = document.getElementById("scannerState");
  const resultBox = document.getElementById("urlResult");

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const url = input.value.trim();

    if (!url) {
      showToast("URL required", "Enter a link before running the scan.", "warning");
      return;
    }

    resultBox.className = "url-result empty";
    resultBox.innerHTML = "<strong>Scan queued</strong><p>Preparing simulated risk analysis.</p>";
    scanner.classList.add("active");

    window.setTimeout(() => {
      const scan = classifyUrl(url);
      scanner.classList.remove("active");
      resultBox.className = `url-result ${scan.key}`;
      resultBox.innerHTML = `<strong>${scan.label}</strong><p>${scan.reason}</p>`;

      const stats = getStats();
      stats.total += 1;
      stats[scan.key] += 1;
      saveStats(stats);

      const scans = getScans();
      scans.unshift({
        id: createId(),
        url,
        result: scan.label,
        key: scan.key,
        createdAt: new Date().toISOString()
      });
      saveScans(scans.slice(0, 50));

      document.getElementById("riskSignal").textContent = scan.label;
      showToast("URL check complete", `${url} was marked ${scan.label}.`, scan.toastType);
      refreshDashboard();
    }, 850);
  });
}

function classifyUrl(rawUrl) {
  const normalized = rawUrl.toLowerCase();
  const hasHttps = normalized.startsWith("https://");
  const hasKeyword = suspiciousKeywords.some((keyword) => normalized.includes(keyword));

  if (!hasHttps) {
    return {
      key: "dangerous",
      label: "Dangerous",
      reason: "This URL does not use HTTPS, so data may be intercepted or manipulated.",
      toastType: "danger"
    };
  }

  if (hasKeyword) {
    return {
      key: "suspicious",
      label: "Suspicious",
      reason: "HTTPS is present, but fraud-like keywords were detected in the link.",
      toastType: "warning"
    };
  }

  return {
    key: "safe",
    label: "Safe",
    reason: "HTTPS is present and no common fraud keywords were detected.",
    toastType: "success"
  };
}

function bindReportTools() {
  document.getElementById("reportForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const reportText = document.getElementById("reportText");
    const text = reportText.value.trim();

    if (text.length < 12) {
      showToast("Report too short", "Add enough detail for analysts to understand the case.", "warning");
      return;
    }

    const reports = getReports();
    reports.unshift({
      id: createId(),
      text,
      createdAt: new Date().toISOString(),
      status: "Pending"
    });
    saveReports(reports);
    reportText.value = "";
    showToast("Report submitted", "The fraud report was saved to localStorage.", "success");
    refreshDashboard();
  });

  document.getElementById("reportSearch").addEventListener("input", renderReportsTable);
  document.getElementById("reportStatusFilter").addEventListener("change", renderReportsTable);
  document.getElementById("exportCsvBtn").addEventListener("click", exportReportsCsv);
}

function bindSettings() {
  document.getElementById("settingsThemeToggle").addEventListener("click", toggleTheme);
  document.getElementById("clearDataBtn").addEventListener("click", () => {
    saveStats({ total: 0, safe: 0, suspicious: 0, dangerous: 0 });
    saveReports([]);
    saveScans([]);
    showToast("Demo data cleared", "Reports and URL statistics were reset.", "success");
    refreshDashboard();
  });
}

function refreshDashboard() {
  renderSummaryCards();
  renderRecentReports();
  renderReportsTable();
  updateAlertCount();
  renderCharts();
}

function renderSummaryCards() {
  const stats = getStats();
  const reports = getReports();
  const cards = [
    { label: "Total URLs checked", value: stats.total, icon: "URL", color: "var(--primary)" },
    { label: "Safe links", value: stats.safe, icon: "OK", color: "var(--safe)" },
    { label: "Suspicious links", value: stats.suspicious, icon: "?", color: "var(--warn)" },
    { label: "Dangerous links", value: stats.dangerous, icon: "!", color: "var(--danger)" },
    { label: "Total reports", value: reports.length, icon: "RP", color: "var(--cyan)" }
  ];

  document.getElementById("summaryCards").innerHTML = cards.map((card) => `
    <article class="summary-card">
      <div class="card-icon" style="background:${card.color}">${card.icon}</div>
      <strong>${card.value}</strong>
      <span>${card.label}</span>
    </article>
  `).join("");
}

function renderRecentReports() {
  const container = document.getElementById("recentReports");
  const reports = getReports().slice(0, 4);

  if (!reports.length) {
    container.innerHTML = `<div class="empty-state">No reports submitted yet.</div>`;
    return;
  }

  container.innerHTML = reports.map((report) => `
    <div class="activity-item">
      <strong>${escapeHtml(report.text).slice(0, 92)}${report.text.length > 92 ? "..." : ""}</strong>
      <span>${formatDate(report.createdAt)} | ${report.status}</span>
    </div>
  `).join("");
}

function renderReportsTable() {
  const tableBody = document.getElementById("reportsTableBody");

  if (!tableBody) {
    return;
  }

  const query = document.getElementById("reportSearch").value.trim().toLowerCase();
  const status = document.getElementById("reportStatusFilter").value;
  const reports = getReports().filter((report) => {
    const matchesText = report.text.toLowerCase().includes(query);
    const matchesStatus = status === "all" || report.status === status;
    return matchesText && matchesStatus;
  });

  if (!reports.length) {
    tableBody.innerHTML = `<tr><td class="empty-state" colspan="4">No reports match the current filter.</td></tr>`;
    return;
  }

  tableBody.innerHTML = reports.map((report) => `
    <tr>
      <td>${escapeHtml(report.text)}</td>
      <td>${formatDate(report.createdAt)}</td>
      <td><span class="status-pill ${report.status.toLowerCase()}">${report.status}</span></td>
      <td>
        <div class="table-actions">
          ${report.status === "Pending" ? `<button class="mini-action" data-resolve="${report.id}" type="button">Mark resolved</button>` : ""}
          <button class="mini-action delete" data-delete="${report.id}" type="button">Delete</button>
        </div>
      </td>
    </tr>
  `).join("");

  tableBody.querySelectorAll("[data-resolve]").forEach((button) => {
    button.addEventListener("click", () => updateReportStatus(button.dataset.resolve, "Resolved"));
  });

  tableBody.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => deleteReport(button.dataset.delete));
  });
}

function updateReportStatus(id, status) {
  const reports = getReports().map((report) => (
    report.id === id ? { ...report, status } : report
  ));
  saveReports(reports);
  showToast("Report updated", "The report was marked as resolved.", "success");
  refreshDashboard();
}

function deleteReport(id) {
  const reports = getReports().filter((report) => report.id !== id);
  saveReports(reports);
  showToast("Report deleted", "The selected report was removed from localStorage.", "warning");
  refreshDashboard();
}

function exportReportsCsv() {
  const reports = getReports();

  if (!reports.length) {
    showToast("Nothing to export", "Submit at least one report before exporting CSV.", "warning");
    return;
  }

  const rows = [
    ["Report text", "Date and time", "Status"],
    ...reports.map((report) => [report.text, formatDate(report.createdAt), report.status])
  ];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cyber-fraud-reports.csv";
  link.click();
  URL.revokeObjectURL(url);
  showToast("CSV exported", "Reports were exported successfully.", "success");
}

function renderAwareness() {
  const grid = document.getElementById("awarenessGrid");
  grid.innerHTML = awarenessTips.map((tip) => `
    <article class="tip-card">
      <p class="overline">Cyber safety</p>
      <h3>${tip.title}</h3>
      <p>${tip.text}</p>
      <ul>
        ${tip.points.map((point) => `<li>${point}</li>`).join("")}
      </ul>
    </article>
  `).join("");
}

function renderCharts() {
  if (!window.Chart || !document.getElementById("urlPieChart")) {
    return;
  }

  const stats = getStats();
  const reports = getReports();
  const textColor = getComputedStyle(document.body).getPropertyValue("--ink").trim();
  const gridColor = getComputedStyle(document.body).getPropertyValue("--line").trim();

  if (pieChart) {
    pieChart.destroy();
  }

  pieChart = new Chart(document.getElementById("urlPieChart"), {
    type: "doughnut",
    data: {
      labels: ["Safe", "Suspicious", "Dangerous"],
      datasets: [{
        data: [stats.safe, stats.suspicious, stats.dangerous],
        backgroundColor: ["#16a34a", "#f59e0b", "#dc2626"],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          labels: { color: textColor, font: { weight: "bold" } }
        }
      }
    }
  });

  const reportBuckets = bucketReportsByDate(reports);

  if (barChart) {
    barChart.destroy();
  }

  barChart = new Chart(document.getElementById("reportsBarChart"), {
    type: "bar",
    data: {
      labels: reportBuckets.labels,
      datasets: [{
        label: "Reports",
        data: reportBuckets.values,
        backgroundColor: "#2563eb",
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      scales: {
        x: {
          ticks: { color: textColor },
          grid: { color: gridColor }
        },
        y: {
          beginAtZero: true,
          ticks: { color: textColor, precision: 0 },
          grid: { color: gridColor }
        }
      },
      plugins: {
        legend: {
          labels: { color: textColor, font: { weight: "bold" } }
        }
      }
    }
  });
}

function bucketReportsByDate(reports) {
  const labels = [];
  const values = [];

  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    labels.push(key.slice(5));
    values.push(reports.filter((report) => report.createdAt.slice(0, 10) === key).length);
  }

  return { labels, values };
}

function updateAlertCount() {
  const pendingReports = getReports().filter((report) => report.status === "Pending").length;
  const dangerousScans = getScans().filter((scan) => scan.key === "dangerous").length;
  document.getElementById("alertCount").textContent = pendingReports + dangerousScans;
}

function applySavedTheme() {
  if (localStorage.getItem(STORAGE_KEYS.theme) === "dark") {
    document.body.classList.add("dark");
  }
}

function toggleTheme() {
  document.body.classList.toggle("dark");
  localStorage.setItem(STORAGE_KEYS.theme, document.body.classList.contains("dark") ? "dark" : "light");
  renderCharts();
}

function showToast(title, message, type = "success") {
  const region = document.getElementById("toastRegion");

  if (!region) {
    return;
  }

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<strong>${title}</strong><span>${message}</span>`;
  region.appendChild(toast);

  window.setTimeout(() => {
    toast.remove();
  }, 3600);
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function titleCase(value) {
  return value.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function csvCell(value) {
  return `"${String(value).replaceAll("\"", "\"\"")}"`;
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}
