import {
  getFirestore,
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  doc,
  updateDoc,
  deleteDoc
} from "https://www.gstatic.com/firebasejs/10.5.0/firebase-firestore.js";
import {
  getAuth,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.5.0/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.5.0/firebase-app.js";

// --- YENİ FIREBASE AYARLARI BURAYA EKLENDİ ---
const firebaseConfig = {
  apiKey: "AIzaSyDb7YiFPU0NG-zKhXGhJXvJ-o9HCZpz75s",
  authDomain: "mynotes-4d234.firebaseapp.com",
  projectId: "mynotes-4d234",
  storageBucket: "mynotes-4d234.firebasestorage.app",
  messagingSenderId: "820218965322",
  appId: "1:820218965322:web:6e21b4ef81cb98dd7f65b3"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Kullanıcı oturumu
let currentUser = null;

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
  } else {
    currentUser = user;
    const emailSpan = document.getElementById("user-email");
    if (emailSpan) emailSpan.textContent = user.email;
    loadUserNotes();
  }
});

// HTML elemanları
const taskTitle = document.getElementById("taskTitle");
const taskNote = document.getElementById("taskNote");
const dueDate = document.getElementById("dueDate");
const addTaskBtn = document.getElementById("addTask");
const taskContainer = document.getElementById("taskContainer");
const filterButtons = document.querySelectorAll(".filter-btn");
const logoutBtn = document.getElementById("logout");

let currentFilter = "all";
let tasks = [];

// Logout işlemi
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    try {
      await signOut(auth);
      window.location.href = "login.html";
    } catch (error) {
      console.error("Logout error:", error);
    }
  });
}

// Firebase'den verileri çek
function loadUserNotes() {
  const q = query(collection(db, "tasks"), where("userId", "==", currentUser.uid));

  onSnapshot(q, (snapshot) => {
    tasks = [];
    snapshot.forEach((docSnap) => {
      tasks.push({ id: docSnap.id, ...docSnap.data() });
    });
    renderNotes();
  });
}

// Ekrana yazdır
function renderNotes() {
  taskContainer.innerHTML = "";

  let filtered = currentFilter === "all"
    ? tasks
    : tasks.filter((t) => t.status === currentFilter);

  filtered.forEach((task) => {
    const div = document.createElement("div");
    div.classList.add("task-card");
    div.innerHTML = `
      <div class="task-title">${task.title}</div>
      <div class="task-note">${task.note}</div>
      <div class="task-date">Due: ${task.dueDate}</div>
      <div class="task-actions">
        <button onclick="toggleTaskStatus('${task.id}', '${task.status}')">✅</button>
        <button onclick="editTask('${task.id}')">✏️</button>
        <button onclick="deleteTask('${task.id}')">🗑️</button>
      </div>
    `;
    taskContainer.appendChild(div);
  });
}

// Yeni task ekleme
addTaskBtn.addEventListener("click", async () => {
  const title = taskTitle.value.trim();
  const note = taskNote.value.trim();
  const due = dueDate.value;

  if (!title || !note || !due) {
    alert("Please fill all fields.");
    return;
  }

  await addDoc(collection(db, "tasks"), {
    title,
    note,
    dueDate: due,
    userId: currentUser.uid,
    status: "active",
    createdAt: new Date()
  });

  taskTitle.value = "";
  taskNote.value = "";
  dueDate.value = "";
});

// Görev durumunu toggle et: active <--> completed
window.toggleTaskStatus = async function (taskId, currentStatus) {
  const newStatus = currentStatus === "completed" ? "active" : "completed";
  const ref = doc(db, "tasks", taskId);
  await updateDoc(ref, { status: newStatus });
};

// Sil
window.deleteTask = async function (taskId) {
  const ref = doc(db, "tasks", taskId);
  await deleteDoc(ref);
};

// Düzenleme
window.editTask = async function (taskId) {
  const task = tasks.find(t => t.id === taskId);
  const newTitle = prompt("New title:", task.title);
  const newNote = prompt("New note:", task.note);
  const newDue = prompt("New due date (yyyy-mm-dd):", task.dueDate);

  if (newTitle && newNote && newDue) {
    const ref = doc(db, "tasks", taskId);
    await updateDoc(ref, {
      title: newTitle,
      note: newNote,
      dueDate: newDue
    });
  }
};

// Filtreler
filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderNotes();
  });
});