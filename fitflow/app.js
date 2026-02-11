// ===============================
// FitFlow – LocalStorage App
// ===============================

// Current user
let currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;
let editingPlanId = null;
let editingProgressId = null;

// ===============================
// INIT
// ===============================
document.addEventListener("DOMContentLoaded", () => {
  const today = new Date().toISOString().split("T")[0];
  const dateInput = document.getElementById("exerciseDate");
  if (dateInput) dateInput.value = today;

  if (currentUser) {
    updateNavigation();
    showPage("dashboard");
  } else {
    showPage("home");
  }

  const registerForm = document.getElementById("registerForm");
  const loginForm = document.getElementById("loginForm");
  const exerciseForm = document.getElementById("exerciseForm");
  const progressForm = document.getElementById("progressForm");

  if (registerForm) registerForm.addEventListener("submit", handleRegister);
  if (loginForm) loginForm.addEventListener("submit", handleLogin);
  if (exerciseForm) exerciseForm.addEventListener("submit", handleAddExercise);
  if (progressForm) progressForm.addEventListener("submit", handleLogProgress);
});

// ===============================
// NAVIGATION
// ===============================
function showPage(pageName) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const page = document.getElementById(pageName);
  if (!page) return;

  page.classList.add("active");

  if (pageName === "dashboard" && currentUser) loadStats();
  if (pageName === "plans" && currentUser) loadExercisePlans();
  if (pageName === "progress" && currentUser) {
    loadProgress();
    loadExerciseDropdown();
  }
}

function updateNavigation() {
  const show = currentUser ? "inline-block" : "none";
  const hide = currentUser ? "none" : "inline-block";

  ["dashLink", "plansLink", "progressLink", "logoutBtn"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = show;
  });

  ["heroLoginBtn", "heroRegisterBtn", "ctaLoginBtn", "ctaRegisterBtn"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = hide;
  });
}

// ===============================
// STORAGE HELPERS
// ===============================
const getUsers = () => JSON.parse(localStorage.getItem("users")) || [];
const saveUsers = users => localStorage.setItem("users", JSON.stringify(users));

const getPlans = () => JSON.parse(localStorage.getItem("exercisePlans")) || [];
const savePlans = plans => localStorage.setItem("exercisePlans", JSON.stringify(plans));

const getProgress = () => JSON.parse(localStorage.getItem("progressRecords")) || [];
const saveProgress = data => localStorage.setItem("progressRecords", JSON.stringify(data));

const nextId = (arr, key) => arr.length ? Math.max(...arr.map(i => i[key])) + 1 : 1;

const getDayName = d =>
  ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"][d - 1];

// ===============================
// AUTH
// ===============================
function handleRegister(e) {
  e.preventDefault();

  const username = regUsername.value.trim();
  const email = regEmail.value.trim();
  const password = regPassword.value;

  const users = getUsers();
  if (users.some(u => u.username === username || u.email === email)) {
    showMessage(registerMessage, "User already exists", "error");
    return;
  }

  users.push({
    user_id: nextId(users, "user_id"),
    username,
    email,
    password
  });

  saveUsers(users);
  showMessage(registerMessage, "Registered successfully!", "success");
  e.target.reset();
  setTimeout(() => showPage("login"), 1000);
}

function handleLogin(e) {
  e.preventDefault();

  const user = getUsers().find(
    u => u.username === loginUsername.value.trim() && u.password === loginPassword.value
  );

  if (!user) {
    showMessage(loginMessage, "Invalid login", "error");
    return;
  }

  currentUser = user;
  localStorage.setItem("currentUser", JSON.stringify(user));
  updateNavigation();
  showPage("dashboard");
}

function logout() {
  currentUser = null;
  localStorage.removeItem("currentUser");
  updateNavigation();
  showPage("home");
}

// ===============================
// EXERCISE PLANS (FIXED)
// ===============================
function loadExercisePlans() {
  const list = document.getElementById("exercisePlansList");
  list.innerHTML = "";

  const plans = getPlans().filter(p => p.user_id === currentUser.user_id);
  if (!plans.length) {
    list.innerHTML = "<p>No exercises added.</p>";
    return;
  }

  plans.forEach(p => {
    const div = document.createElement("div");
    div.className = "exercise-item";
    div.innerHTML = `
      <div>
        <b>${p.exercise_name}</b><br>
        Day ${p.day_number} (${p.day_name})<br>
        Sets: ${p.sets} | Reps: ${p.reps} ${p.duration_minutes ? "| " + p.duration_minutes + " min" : ""}
      </div>
      <div>
        <button class="btn btn-secondary" onclick="editExercise(${p.plan_id})">Edit</button>
        <button class="btn btn-danger" onclick="deleteExercise(${p.plan_id})">Delete</button>
      </div>`;
    list.appendChild(div);
  });
}

function handleAddExercise(e) {
  e.preventDefault();

  const plans = getPlans();

  const data = {
    day_number: +dayNumber.value,
    day_name: getDayName(+dayNumber.value),
    exercise_name: exerciseName.value.trim(),
    sets: sets.value,
    reps: reps.value,
    duration_minutes: duration.value || null
  };

  if (editingPlanId) {
    const i = plans.findIndex(p => p.plan_id === editingPlanId);
    plans[i] = { ...plans[i], ...data };
    editingPlanId = null;
  } else {
    plans.push({
      plan_id: nextId(plans, "plan_id"),
      user_id: currentUser.user_id,
      ...data
    });
  }

  savePlans(plans);
  exerciseForm.reset();
  hideAddExerciseForm();
  loadExercisePlans();
}

function editExercise(id) {
  const plan = getPlans().find(p => p.plan_id === id);
  if (!plan) return;

  dayNumber.value = plan.day_number;
  exerciseName.value = plan.exercise_name;
  sets.value = plan.sets;
  reps.value = plan.reps;
  duration.value = plan.duration_minutes || "";

  editingPlanId = id;
  exerciseFormTitle.textContent = "Edit Exercise";
  exerciseSubmitBtn.textContent = "Update Exercise";
  cancelEditExerciseBtn.style.display = "inline-block";
  showAddExerciseForm();
}

function cancelEditExercise() {
  editingPlanId = null;
  exerciseForm.reset();
  exerciseFormTitle.textContent = "Add New Exercise";
  exerciseSubmitBtn.textContent = "Add Exercise";
  cancelEditExerciseBtn.style.display = "none";
  hideAddExerciseForm();
}

function deleteExercise(id) {
  if (!confirm("Delete this exercise?")) return;
  savePlans(getPlans().filter(p => p.plan_id !== id));
  loadExercisePlans();
}

// ===============================
// PROGRESS TRACKING (FINAL FIX)
// ===============================

function handleLogProgress(e) {
  e.preventDefault();
  if (!currentUser) return;

  const planId = document.getElementById("planId").value;
  const exerciseDate = document.getElementById("exerciseDate").value;
  const actualSets = parseInt(document.getElementById("actualSets").value) || 0;
  const actualReps = parseInt(document.getElementById("actualReps").value) || 0;
  const actualDuration =
    parseInt(document.getElementById("actualDuration").value) || 0;
  const notes = document.getElementById("notes").value.trim();
  const messageDiv = document.getElementById("progressMessage");

  if (!planId || !exerciseDate) {
    showMessage(messageDiv, "Please select exercise and date", "error");
    return;
  }

  const exerciseName =
    document.querySelector(`#planId option[value="${planId}"]`).textContent;

  const records = getProgress();

  records.push({
    progress_id: nextId(records, "progress_id"),
    user_id: currentUser.user_id,
    exercise_name: exerciseName,
    exercise_date: exerciseDate,
    actual_sets: actualSets,
    actual_reps: actualReps,
    actual_duration_minutes: actualDuration,
    notes,
    completed: true,
    created_at: new Date().toISOString()
  });

  saveProgress(records);

  showMessage(messageDiv, "Progress logged successfully!", "success");

  progressForm.reset();
  document.getElementById("exerciseDate").value =
    new Date().toISOString().split("T")[0];

  loadProgress();
  loadStats();
}

function loadProgress() {
  if (!currentUser) return;

  const list = document.getElementById("progressList");
  list.innerHTML = "";

  const records = getProgress()
    .filter(r => r.user_id === currentUser.user_id)
    .sort((a, b) => new Date(b.exercise_date) - new Date(a.exercise_date));

  if (!records.length) {
    list.innerHTML = "<p>No progress logged yet.</p>";
    return;
  }

  records.forEach(r => {
    const div = document.createElement("div");
    div.className = "progress-item";

    div.innerHTML = `
      <div class="progress-date">
        ${r.exercise_name} - ${r.exercise_date}
      </div>
      <div class="progress-details">
        Sets: ${r.actual_sets} |
        Reps: ${r.actual_reps} |
        Duration: ${r.actual_duration_minutes} min
      </div>
      ${r.notes ? `<div class="progress-notes">Notes: ${r.notes}</div>` : ""}
      <button class="btn btn-danger" onclick="deleteProgress(${r.progress_id})">
        Delete
      </button>
    `;

    list.appendChild(div);
  });
}

function deleteProgress(progressId) {
  if (!confirm("Delete this progress entry?")) return;

  const records = getProgress().filter(r => r.progress_id !== progressId);
  saveProgress(records);
  loadProgress();
  loadStats();
}


// ===============================
// DASHBOARD STATS
// ===============================
function loadStats() {
  const records = getProgress().filter(r => r.user_id === currentUser.user_id);
  totalWorkouts.textContent = records.length;

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  weekWorkouts.textContent = records.filter(r => new Date(r.exercise_date) >= weekAgo).length;

  currentStreak.textContent = records.length ? 1 : 0;
}

// ===============================
// UI HELPERS
// ===============================
function showAddExerciseForm() {
  addExerciseForm.classList.remove("hidden");
}
function hideAddExerciseForm() {
  addExerciseForm.classList.add("hidden");
}
function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message show ${type}`;
}
