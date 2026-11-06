// Shared functions for all pages (panel, game, event)

const STORAGE_KEY = "financialGame";
const USER_KEY = "financialGameUser";

window.game = null;

const GAME_STATUS = {
    CREATED: "created",
    STARTED: "started",
    FINISHED: "finished"
};

const GAME_ROLE = {
    STUDENT: "student",
    TEACHER: "teacher"
}

function saveGame() {
    try {
        const data = JSON.stringify(window.game);
        if (data === undefined) {
            console.error("Game data cannot be converted to JSON.");
        }

        localStorage.setItem(STORAGE_KEY, data);
        return true;
    } catch (error) {
        console.error("Could not save game data.", error);
        return false;
    }
}

function loadGame() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) {
        window.game = null;
        return false;
    }

    try {
        window.game = JSON.parse(data);
        return true;
    } catch (error) {
        window.game = null;
        console.error("Could not parse saved game data.", error);
        return false;
    }
}

function deleteGame() {
    localStorage.removeItem(STORAGE_KEY);
    window.game = null;
}

loadGame();

function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function createGameCode() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789";
    let code = "";
    for (let i=0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

function formatEuro(amount) {
    return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(amount);
}

function formatDate(isoDate) {
    return new Date(isoDate).toLocaleString("nl-NL", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit"
    });
}

// Logged-in user (per browser tab, cleared when the tab is closed)
function saveUser(user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

function loadUser() {
    const data = sessionStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
}

function logOut() {
    sessionStorage.removeItem(USER_KEY);
    window.location.href = "index.html";
}

// Redirect to the login page if the user does not have the required role
function requireRole(role) {
    const user = loadUser();
    if (!user || user.role !== role) {
        window.location.href = "index.html";
        return null;
    }
    return user;
}
