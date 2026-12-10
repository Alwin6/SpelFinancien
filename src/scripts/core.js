// Shared functions for all pages (panel, game, event)

const STORAGE_KEY = "financialGame";
const USER_KEY = "financialGameUser";

/**
 * @typedef {"created" | "started" | "paused" | "finished"} GameStatus
 * @typedef {"student" | "teacher"} GameRole
 * @typedef {{id: string, name: string, price: number, points: number}} Goal
 * @typedef {{id: string, name: string, balance: number, points: number, purchasedGoals?: string[], selectedGoals?: string[]}} Participant
 * @typedef {{id: string, code: string, name: string, status: GameStatus, startBalance: number, roundCount: number, currentRound: number, createdAt: string, goals: Goal[], participants: Participant[]}} Game
 * @typedef {{role: GameRole, id?: string, name: string}} User
 */

/** @type {Game | null} */
window.game = null;

const GAME_STATUS = {
    CREATED: "created",
    STARTED: "started",
    PAUSED: "paused",
    FINISHED: "finished"
};

const GAME_ROLE = {
    STUDENT: "student",
    TEACHER: "teacher"
}

/** @returns {Goal[]} Returns a default goal list. */
function createDefaultGoals() {
    return Array.from({ length: 19 }, (_, index) => {
        const number = index + 1;
        return {
            id: `sample-${number}`,
            name: `Example goal ${number}`,
            price: number * 10,
            points: number * 2
        };
    });
}
window.createDefaultGoals = createDefaultGoals;

/** @returns {boolean} Whether the game was saved successfully. */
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

/** @returns {boolean} Whether a saved game was loaded. */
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

/** Deletes the saved game and clears the in-memory game. */
function deleteGame() {
    localStorage.removeItem(STORAGE_KEY);
    window.game = null;
}

loadGame();

/** @returns {string} Creates a unique ID for a game or participant. */
function createId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** @returns {string} An eight-character game code. */
function createGameCode() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789";
    let code = "";
    for (let i=0; i < 8; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
}

/** Formats an amount as euros.
 * @param {number} amount
 * @returns {string}
 */
function formatEuro(amount) {
    return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(amount);
}

/** Formats an ISO date for display.
 * @param {string} isoDate
 * @returns {string}
 */
function formatDate(isoDate) {
    return new Date(isoDate).toLocaleString("nl-NL", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit"
    });
}

/** Saves the logged-in user for this browser tab.
 * @param {User} user
 */
function saveUser(user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

/** Loads the logged-in user for this tab, if present.
 * @returns {User | null}
 */
function loadUser() {
    const data = sessionStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
}

/** Clears the logged-in user and returns to the login page. */
function logOut() {
    sessionStorage.removeItem(USER_KEY);
    window.location.href = "index.html";
}

/** Redirects to the login page unless the user has the required role.
 * @param {GameRole} role
 * @returns {User | null}
 */
function requireRole(role) {
    const user = loadUser();
    if (!user || user.role !== role) {
        window.location.href = "index.html";
        return null;
    }
    return user;
}
