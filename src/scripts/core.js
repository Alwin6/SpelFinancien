// Shared functions for all pages (panel, game, event)

const STORAGE_KEY = "financialGame";
const USER_KEY = "financialGameUser";

const GAME_STATUS = {
    CREATED: "created",
    STARTED: "started",
    FINISHED: "finished"
};

function saveGame(game) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
}

function loadGame() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : null;
}

function deleteGame() {
    localStorage.removeItem(STORAGE_KEY);
}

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

// Still used by game.js (test function)
function func(x) {
    return x + 1;
}
