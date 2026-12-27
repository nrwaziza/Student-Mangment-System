const STORAGE_KEY = "edutrack_students";
const DEMO_USERNAME = "admin";
const DEMO_PASSWORD = "admin123";

const $ = (id) => document.getElementById(id);
let students = loadStudents();
let editingId = null;

function loadStudents() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function showApp() {
  $("loginView").classList.add("hidden");
  $("appView").classList.remove("hidden");
  renderAll();
}
$("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  if ($("username").value.trim() === DEMO_USERNAME && $("password").value === DEMO_PASSWORD) {
    sessionStorage.setItem("edutrack_logged_in", "true");
    $("loginError").textContent = "";
    showApp();
  } else $("loginError").textContent = "Incorrect username or password.";
});
$("logoutBtn").addEventListener("click", () => {
  sessionStorage.removeItem("edutrack_logged_in");
  $("appView").classList.add("hidden");
  $("loginView").classList.remove("hidden");
  $("loginForm").reset();
});
if (sessionStorage.getItem("edutrack_logged_in") === "true") showApp();

function setPage(page) {
  const dashboard = page === "dashboard";
  $("dashboardPage").classList.toggle("hidden", !dashboard);
  $("studentsPage").classList.toggle("hidden", dashboard);
  $("pageTitle").textContent = dashboard ? "Dashboard Overview" : "Students Directory";
  document.querySelectorAll(".nav-link[data-page]").forEach(btn => btn.classList.toggle("active", btn.dataset.page === page));
  if (!dashboard) renderStudents();
}
document.querySelectorAll(".nav-link[data-page]").forEach(btn => btn.addEventListener("click", () => setPage(btn.dataset.page)));
$("viewAllBtn").addEventListener("click", () => setPage("students"));
$("headerAddBtn").addEventListener("click", () => openModal());
$("closeModal").addEventListener("click", closeModal);
$("cancelBtn").addEventListener("click", closeModal);
$("studentModal").addEventListener("click", event => { if (event.target === $("studentModal")) closeModal(); });
$("searchInput").addEventListener("input", renderStudents);
$("themeBtn").addEventListener("click", () => document.body.classList.toggle("dark"));

function openModal(student = null) {
  editingId = student ? student.id : null;
  $("studentForm").reset();
  $("formError").textContent = "";
  $("modalTitle").textContent = student ? "Update Student" : "Add Student";
  if (student) {
    $("studentId").value = student.id;
    $("studentId").disabled = true;
    $("studentName").value = student.name;
    $("studentEmail").value = student.email;
    $("studentDepartment").value = student.department;
  } else $("studentId").disabled = false;
  $("studentModal").classList.remove("hidden");
  $("studentName").focus();
}
function closeModal() {
  $("studentModal").classList.add("hidden");
  $("studentId").disabled = false;
}
$("studentForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("studentId").value.trim();
  const name = $("studentName").value.trim();
  const email = $("studentEmail").value.trim();
  const department = $("studentDepartment").value.trim();
  if (!id || !name || !email || !department) {
    $("formError").textContent = "Please complete all fields.";
    return;
  }
  const duplicate = students.some(s => s.id.toLowerCase() === id.toLowerCase() && s.id !== editingId);
  if (duplicate) {
    $("formError").textContent = "This Student ID already exists. Please use a unique ID.";
    return;
  }
  if (editingId) {
    students = students.map(s => s.id === editingId ? {...s, name, email, department} : s);
  } else {
    students.push({id, name, email, department, createdAt: Date.now()});
  }
  saveStudents();
  closeModal();
  renderAll();
  if (!$("studentsPage").classList.contains("hidden")) renderStudents();
});
function renderStudents() {
  const term = ($("searchInput").value || "").trim().toLowerCase();
  const filtered = students.filter(s => [s.id,s.name,s.email,s.department].some(v => v.toLowerCase().includes(term)));
  $("studentTableBody").innerHTML = filtered.map(s => `
    <tr>
      <td><b>${escapeHTML(s.id)}</b></td><td>${escapeHTML(s.name)}</td>
      <td>${escapeHTML(s.email)}</td><td>${escapeHTML(s.department)}</td>
      <td><button class="action-btn" data-edit="${escapeHTML(s.id)}">Edit</button><button class="action-btn delete-btn" data-delete="${escapeHTML(s.id)}">Delete</button></td>
    </tr>`).join("");
  $("emptyMessage").classList.toggle("hidden", filtered.length !== 0);
  $("studentTableBody").querySelectorAll("[data-edit]").forEach(btn => btn.addEventListener("click", () => {
    const student = students.find(s => s.id === btn.dataset.edit);
    if (student) openModal(student);
  }));
  $("studentTableBody").querySelectorAll("[data-delete]").forEach(btn => btn.addEventListener("click", () => {
    const id = btn.dataset.delete;
    const student = students.find(s => s.id === id);
    if (student && confirm(`Are you sure you want to delete ${student.name}?`)) {
      students = students.filter(s => s.id !== id);
      saveStudents(); renderAll(); renderStudents();
    }
  }));
}
function renderDashboard() {
  $("totalStudents").textContent = students.length;
  const departments = [...new Set(students.map(s => s.department))].sort();
  $("totalDepartments").textContent = departments.length;
  const counts = departments.map(dept => ({dept, count: students.filter(s => s.department === dept).length}));
  const max = Math.max(1, ...counts.map(x => x.count));
  $("departmentSummary").innerHTML = counts.length ? counts.map(x => `
    <div class="department-row"><div class="department-meta"><b>${escapeHTML(x.dept)}</b><span>${x.count} student${x.count === 1 ? "" : "s"}</span></div>
    <div class="bar"><span style="width:${(x.count/max)*100}%"></span></div></div>`).join("") : '<p class="muted">No student records yet.</p>';
  const recent = [...students].sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0,4);
  $("recentStudents").innerHTML = recent.length ? recent.map(s => `
    <div class="recent-item"><div class="recent-info"><div class="avatar">${escapeHTML(s.name.split(" ").map(w => w[0]).slice(0,2).join("").toUpperCase())}</div>
    <div><b>${escapeHTML(s.name)}</b><small>${escapeHTML(s.department)} · ID ${escapeHTML(s.id)}</small></div></div></div>`).join("") : '<p class="muted">No recent students to show.</p>';
}
function renderAll() { renderDashboard(); renderStudents(); }
$("exportBtn").addEventListener("click", () => {
  if (!students.length) { alert("There are no student records to export."); return; }
  const rows = [["Student ID","Name","Email","Department"], ...students.map(s => [s.id,s.name,s.email,s.department])];
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], {type:"text/csv;charset=utf-8;"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = "students.csv"; link.click();
  URL.revokeObjectURL(url);
});
