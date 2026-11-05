// Login page: choose student or teacher and redirect

const TEACHER_PASSWORD = "teacher123"; // Note: test only, visible in the source code

const tabs = document.querySelectorAll(".tab");
const studentForm = document.getElementById("student-form");
const teacherForm = document.getElementById("teacher-form");
const loginError = document.getElementById("login-error");

function showError(text) {
    loginError.textContent = text;
    loginError.hidden = false;
}

function switchRole(role) {
    tabs.forEach(tab => tab.classList.toggle("active", tab.dataset.role === role));
    studentForm.hidden = role !== "student";
    teacherForm.hidden = role !== "teacher";
    loginError.hidden = true;
}

function fillStudentList() {
    const game = loadGame();
    const select = document.getElementById("student-name");

    if (!game || game.participants.length === 0) {
        document.getElementById("no-game").hidden = false;
        select.disabled = true;
        studentForm.querySelector("button").disabled = true;
        return;
    }

    game.participants.forEach(participant => {
        const option = document.createElement("option");
        option.value = participant.id;
        option.textContent = participant.name;
        select.appendChild(option);
    });
}

tabs.forEach(tab => tab.addEventListener("click", () => switchRole(tab.dataset.role)));

studentForm.addEventListener("submit", event => {
    event.preventDefault();
    const id = document.getElementById("student-name").value;
    const participant = loadGame()?.participants.find(p => p.id === id);

    if (!participant) {
        showError("Please choose your name from the list.");
        return;
    }

    saveUser({ role: "student", id: participant.id, name: participant.name });
    window.location.href = "game.html";
});

teacherForm.addEventListener("submit", event => {
    event.preventDefault();
    const password = document.getElementById("teacher-password").value;

    if (password !== TEACHER_PASSWORD) {
        showError("Incorrect password.");
        return;
    }

    saveUser({ role: "teacher", name: "Teacher" });
    window.location.href = "panel.html";
});

fillStudentList();
