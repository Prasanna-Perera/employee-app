const USE_LOCAL_STORAGE_FALLBACK = true;
const STORAGE_KEYS = {
  employees: "hr_portal_employees_v1",
  departments: "hr_portal_departments_v1",
  designations: "hr_portal_designations_v1",
};

const DEFAULT_DEPARTMENTS = [
  { departmentId: 1, departmentName: "Engineering" },
  { departmentId: 2, departmentName: "Human Resources" },
  { departmentId: 3, departmentName: "Finance" },
];

const DEFAULT_DESIGNATIONS_BY_DEPT = {
  1: [
    { designationId: 101, designationName: "Software Engineer" },
    { designationId: 102, designationName: "QA Engineer" },
  ],
  2: [
    { designationId: 201, designationName: "HR Executive" },
    { designationId: 202, designationName: "Talent Acquisition Specialist" },
  ],
  3: [
    { designationId: 301, designationName: "Accountant" },
    { designationId: 302, designationName: "Financial Analyst" },
  ],
};

let employees = [];
let departments = [];
let designations = [];
let employeeModalInstance = null;
let currentView = "employees";

document.addEventListener("DOMContentLoaded", () => {
  const modalEl = document.getElementById("employeeModal");
  if (modalEl && window.bootstrap) {
    employeeModalInstance = new bootstrap.Modal(modalEl);
  }

  document.getElementById("btnOpenAdd")?.addEventListener("click", openAddModal);
  document.getElementById("employeeForm")?.addEventListener("submit", handleFormSubmit);
  document.getElementById("departmentId")?.addEventListener("change", (e) => {
    loadDesignations(e.target.value);
  });

  document.querySelector('a[href="#employees"]')?.addEventListener("click", (e) => {
    e.preventDefault();
    switchView("employees");
  });

  document.querySelector('a[href="#departments"]')?.addEventListener("click", (e) => {
    e.preventDefault();
    switchView("departments");
  });

  document.getElementById("btnRefreshDepartments")?.addEventListener("click", async () => {
    await loadDepartments();
    renderDepartmentsTable();
  });

  initApp();
});

function readStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallbackValue;
  } catch {
    return fallbackValue;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("localStorage write failed:", err);
  }
}

function extractList(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
}

function extractItem(payload) {
  if (!payload) return null;
  if (payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)) {
    return payload.data;
  }
  return payload;
}

function showAlert(type, message) {
  const alertBox = document.getElementById("alertBox");
  if (!alertBox) return;
  alertBox.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${escapeHtml(message)}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function initApp() {
  await loadDepartments();
  await loadEmployees();
}

function switchView(viewName) {
  currentView = viewName;
  const empSection = document.getElementById("employeesSection");
  const deptSection = document.getElementById("departmentsSection");
  const heading = document.querySelector("main h4");
  const empLink = document.querySelector('a[href="#employees"]');
  const deptLink = document.querySelector('a[href="#departments"]');

  if (viewName === "departments") {
    empSection?.classList.add("d-none");
    deptSection?.classList.remove("d-none");
    if (heading) heading.textContent = "Departments";

    deptLink?.classList.add("active", "bg-primary");
    deptLink?.classList.remove("text-white-50");
    empLink?.classList.remove("active", "bg-primary");
    empLink?.classList.add("text-white-50");

    renderDepartmentsTable();
  } else {
    deptSection?.classList.add("d-none");
    empSection?.classList.remove("d-none");
    if (heading) heading.textContent = "Employee Records";

    empLink?.classList.add("active", "bg-primary");
    empLink?.classList.remove("text-white-50");
    deptLink?.classList.remove("active", "bg-primary");
    deptLink?.classList.add("text-white-50");
  }
}

async function loadDepartments() {
  try {
    if (USE_LOCAL_STORAGE_FALLBACK) {
      const savedDepts = readStorage(STORAGE_KEYS.departments, null);
      departments = savedDepts ?? DEFAULT_DEPARTMENTS;
      if (!savedDepts) writeStorage(STORAGE_KEYS.departments, departments);
    } else {
      const res = await apiGet("/GetDepartments");
      departments = extractList(res);
    }

    const deptSelect = document.getElementById("departmentId");
    if (deptSelect) {
      deptSelect.innerHTML = `<option value="">Select Department</option>`;
      departments.forEach((d) => {
        const id = d.departmentId ?? d.id;
        const name = d.departmentName ?? d.name ?? `Dept #${id}`;
        deptSelect.innerHTML += `<option value="${id}">${escapeHtml(name)}</option>`;
      });
    }

    if (currentView === "departments") {
      renderDepartmentsTable();
    }
  } catch (err) {
    console.warn("Departments load failed:", err.message);
  }
}

function renderDepartmentsTable() {
  const tbody = document.getElementById("departmentTableBody");
  if (!tbody) return;

  if (!departments.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="2" class="text-center text-muted py-4">No departments found.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = departments
    .map((d) => {
      const id = d.departmentId ?? d.id ?? "-";
      const name = d.departmentName ?? d.name ?? `Dept #${id}`;
      return `
        <tr>
          <td>${escapeHtml(id)}</td>
          <td class="fw-medium">${escapeHtml(name)}</td>
        </tr>
      `;
    })
    .join("");
}

async function loadDesignations(deptId, selectedDesignationId = "") {
  const desigSelect = document.getElementById("designationId");
  if (!desigSelect) return;

  desigSelect.innerHTML = `<option value="">Select Designation</option>`;
  designations = [];

  if (!deptId) return;

  try {
    if (USE_LOCAL_STORAGE_FALLBACK) {
      designations = DEFAULT_DESIGNATIONS_BY_DEPT[Number(deptId)] ?? [];
    } else {
      const res = await apiGet(`/GetDesignationsByDeptId?deptId=${encodeURIComponent(deptId)}`);
      designations = extractList(res);
    }

    designations.forEach((item) => {
      const id = item.designationId ?? item.id;
      const name = item.designationName ?? item.name ?? `Designation #${id}`;
      desigSelect.innerHTML += `<option value="${id}">${escapeHtml(name)}</option>`;
    });

    if (selectedDesignationId) {
      desigSelect.value = String(selectedDesignationId);
    }
  } catch (err) {
    console.warn("Designations load failed:", err.message);
  }
}

function getDepartmentName(deptId) {
  if (!deptId) return "-";
  const found = departments.find((d) => String(d.departmentId ?? d.id) === String(deptId));
  return found ? (found.departmentName ?? found.name ?? `#${deptId}`) : `#${deptId}`;
}

function getDesignationName(desigId) {
  if (!desigId) return "-";
  for (const list of Object.values(DEFAULT_DESIGNATIONS_BY_DEPT)) {
    const found = list.find((d) => String(d.designationId ?? d.id) === String(desigId));
    if (found) return found.designationName ?? found.name;
  }
  const activeFound = designations.find((d) => String(d.designationId ?? d.id) === String(desigId));
  return activeFound ? (activeFound.designationName ?? activeFound.name) : `#${desigId}`;
}

async function loadEmployees() {
  const tbody = document.getElementById("employeeTableBody");
  if (!tbody) return;

  try {
    if (USE_LOCAL_STORAGE_FALLBACK) {
      employees = readStorage(STORAGE_KEYS.employees, []);
    } else {
      const res = await apiGet("/GetEmployees");
      employees = extractList(res);
    }
    renderEmployeesTable();
  } catch (err) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-danger py-4">
          Could not load employees (${escapeHtml(err.message)}). Check API_BASE_URL in js/config.js.
        </td>
      </tr>
    `;
  }
}

function renderEmployeesTable() {
  const tbody = document.getElementById("employeeTableBody");
  if (!tbody) return;

  if (!employees.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-muted py-4">No employee records found. Click "+ Add Employee" to add one.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = employees
    .map((emp) => {
      const id = emp.employeeId ?? emp.id ?? "";
      const salaryVal = emp.salary != null && emp.salary !== "" ? Number(emp.salary).toFixed(2) : "-";
      const deptText = emp.departmentName ?? getDepartmentName(emp.departmentId);
      const desigText = emp.designationName ?? getDesignationName(emp.designationId);

      return `
        <tr>
          <td>${escapeHtml(id)}</td>
          <td class="fw-medium">${escapeHtml(emp.fullName)}</td>
          <td>${escapeHtml(emp.email)}</td>
          <td>${escapeHtml(deptText)}</td>
          <td>${escapeHtml(desigText)}</td>
          <td>${escapeHtml(salaryVal)}</td>
          <td class="text-end">
            <button class="btn btn-outline-primary btn-action me-1" onclick="openEditModal(${id})">Edit</button>
            <button class="btn btn-outline-danger btn-action" onclick="deleteEmployee(${id})">Delete</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function openAddModal() {
  document.getElementById("employeeForm")?.reset();
  document.getElementById("employeeId").value = "";
  document.getElementById("designationId").innerHTML = `<option value="">Select Designation</option>`;
  document.getElementById("employeeModalLabel").textContent = "Add Employee";
  employeeModalInstance?.show();
}

async function openEditModal(id) {
  try {
    let emp = null;
    if (USE_LOCAL_STORAGE_FALLBACK) {
      emp = employees.find((item) => String(item.employeeId ?? item.id) === String(id)) ?? null;
    } else {
      const res = await apiGet(`/${encodeURIComponent(id)}`);
      emp = extractItem(res);
    }
    if (!emp) throw new Error("Employee record not found");

    document.getElementById("employeeId").value = emp.employeeId ?? emp.id ?? id;
    document.getElementById("fullName").value = emp.fullName ?? "";
    document.getElementById("email").value = emp.email ?? "";
    document.getElementById("phone").value = emp.phone ?? "";
    document.getElementById("gender").value = emp.gender ?? "";
    document.getElementById("dateOfJoining").value = emp.dateOfJoining
      ? String(emp.dateOfJoining).split("T")[0]
      : "";
    document.getElementById("employeeType").value = emp.employeeType ?? "";
    document.getElementById("salary").value = emp.salary ?? "";

    const deptId = emp.departmentId ?? "";
    const desigId = emp.designationId ?? "";
    document.getElementById("departmentId").value = deptId ? String(deptId) : "";
    await loadDesignations(deptId, desigId);

    document.getElementById("employeeModalLabel").textContent = "Edit Employee";
    employeeModalInstance?.show();
  } catch (err) {
    showAlert("danger", `Failed to load employee: ${err.message}`);
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();

  const id = document.getElementById("employeeId").value.trim();
  const dateVal = document.getElementById("dateOfJoining").value;
  const deptVal = document.getElementById("departmentId").value;
  const desigVal = document.getElementById("designationId").value;
  const salaryVal = document.getElementById("salary").value;

  const payload = {
    fullName: document.getElementById("fullName").value.trim(),
    email: document.getElementById("email").value.trim(),
    phone: document.getElementById("phone").value.trim() || null,
    gender: document.getElementById("gender").value || null,
    dateOfJoining: dateVal ? new Date(dateVal).toISOString() : null,
    departmentId: deptVal ? Number(deptVal) : null,
    designationId: desigVal ? Number(desigVal) : null,
    employeeType: document.getElementById("employeeType").value || null,
    salary: salaryVal !== "" ? Number(salaryVal) : null,
  };

  try {
    if (USE_LOCAL_STORAGE_FALLBACK) {
      if (id) {
        employees = employees.map((item) =>
          String(item.employeeId ?? item.id) === String(id)
            ? { ...item, ...payload, employeeId: Number(id) || id }
            : item
        );
        writeStorage(STORAGE_KEYS.employees, employees);
        showAlert("success", "Employee updated (saved in localStorage)!");
      } else {
        const nextId =
          employees.reduce((max, item) => Math.max(max, Number(item.employeeId ?? item.id) || 0), 0) + 1;
        const newEmp = { ...payload, employeeId: nextId };
        employees.push(newEmp);
        writeStorage(STORAGE_KEYS.employees, employees);
        showAlert("success", "Employee created (saved in localStorage)!");
      }
    } else if (id) {
      await apiPut(`/UpdateEmployee?id=${encodeURIComponent(id)}`, payload);
      showAlert("success", "Employee updated successfully!");
    } else {
      await apiPost("/CreateEmployee", payload);
      showAlert("success", "Employee created successfully!");
    }

    employeeModalInstance?.hide();
    await loadEmployees();
  } catch (err) {
    showAlert("danger", `Save failed: ${err.message}`);
  }
}

async function deleteEmployee(id) {
  if (!confirm("Are you sure you want to delete this employee?")) return;

  try {
    if (USE_LOCAL_STORAGE_FALLBACK) {
      employees = employees.filter((item) => String(item.employeeId ?? item.id) !== String(id));
      writeStorage(STORAGE_KEYS.employees, employees);
      showAlert("success", "Employee deleted (removed from localStorage)!");
    } else {
      await apiDelete(`/DeleteEmployee?id=${encodeURIComponent(id)}`);
      showAlert("success", "Employee deleted successfully!");
    }
    await loadEmployees();
  } catch (err) {
    showAlert("danger", `Delete failed: ${err.message}`);
  }
}

