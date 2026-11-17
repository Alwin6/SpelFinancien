// Login page: choose student or teacher and redirect

const TEACHER_PASSWORD = "teacher123"; // Note: test only, visible in the source code

const tabs = document.querySelectorAll(".tab");
const studentForm = document.getElementById("student-form");
const teacherForm = document.getElementById("teacher-form");
const loginError = document.getElementById("login-error");

document.getElementById("clear-data-button").addEventListener("click", () => {
    if (!confirm("Clear the saved game and login data for this app?")) return;

    deleteGame();
    sessionStorage.removeItem(USER_KEY);
    window.location.reload();
});

/** @param {string} text */
function showError(text) {
    loginError.textContent = text;
    loginError.hidden = false;
}

/** @param {GameRole} role */
function switchRole(role) {
    tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.role === role));
    studentForm.hidden = role !== GAME_ROLE.STUDENT;
    teacherForm.hidden = role !== GAME_ROLE.TEACHER;
    loginError.hidden = true;
}

tabs.forEach(tab => tab.addEventListener("click", () => switchRole(tab.dataset.role)));

studentForm.addEventListener("submit", event => {
    event.preventDefault();
    const code = document.getElementById("game-code").value.trim().toUpperCase();
    const name = document.getElementById("student-name").value.trim();

    if (!code || !name) {
        showError("Enter both the game code and your name.");
        return;
    }

    const previousUser = loadUser();
    const participantId = previousUser
        && previousUser.role === GAME_ROLE.STUDENT
        && previousUser.code === code
        && typeof previousUser.name === "string"
        && previousUser.name.toLowerCase() === name.toLowerCase()
        ? previousUser.id
        : undefined;
    saveUser({ role: GAME_ROLE.STUDENT, id: participantId, code, name });
    window.location.href = "game.html";
});

teacherForm.addEventListener("submit", event => {
    event.preventDefault();
    const password = document.getElementById("teacher-password").value;

    if (password !== TEACHER_PASSWORD) {
        showError("Incorrect password.");
        return;
    }

    saveUser({ role: GAME_ROLE.TEACHER, name: "Teacher" });
    window.location.href = "panel.html";
});
