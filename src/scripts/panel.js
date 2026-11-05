// BE-1: Teacher creates a game

requireRole("teacher");

const form = document.getElementById("game-form");
const errorMessage = document.getElementById("error-message");
const createSection = document.getElementById("create-game");
const overviewSection = document.getElementById("game-overview");

// Convert the student list (text) into a list of participants
function parseStudents(text, defaultBalance) {
    const lines = text.split("\n").map(l => l.trim()).filter(l => l !== "");
    const participants = [];
    const errors = [];

    lines.forEach((line, index) => {
        const parts = line.split(",").map(p => p.trim());
        const name = parts[0];
        let balance = defaultBalance;

        if (parts.length > 1 && parts[1] !== "") {
            balance = parseFloat(parts[1].replace(",", "."));
            if (isNaN(balance) || balance < 0) {
                errors.push(`Line ${index + 1}: invalid balance for "${name}".`);
                return;
            }
        }

        const alreadyExists = participants.some(p => p.name.toLowerCase() === name.toLowerCase());
        if (alreadyExists) {
            errors.push(`"${name}" appears more than once in the list.`);
            return;
        }

        participants.push({ id: createId(), name: name, balance: balance });
    });

    return { participants, errors };
}

function validate(name, startBalance, roundCount, participants) {
    const errors = [];

    if (name === "") errors.push("Enter a name for the game.");
    if (isNaN(startBalance) || startBalance < 0) errors.push("The starting balance must be 0 or higher.");
    if (!Number.isInteger(roundCount) || roundCount < 1 || roundCount > 52) {
        errors.push("The number of rounds must be between 1 and 52.");
    }
    if (participants.length < 1) errors.push("Add at least one student.");

    return errors;
}

function showErrors(errors) {
    if (errors.length === 0) {
        errorMessage.hidden = true;
        errorMessage.textContent = "";
        return;
    }
    errorMessage.hidden = false;
    errorMessage.innerHTML = "";
    errors.forEach(error => {
        const line = document.createElement("div");
        line.textContent = error;
        errorMessage.appendChild(line);
    });
}

function createGame(event) {
    event.preventDefault();

    const name = document.getElementById("game-name").value.trim();
    const startBalance = parseFloat(document.getElementById("start-balance").value);
    const roundCount = parseInt(document.getElementById("round-count").value, 10);
    const studentsText = document.getElementById("students").value;

    const result = parseStudents(studentsText, startBalance);
    const errors = result.errors.concat(validate(name, startBalance, roundCount, result.participants));

    showErrors(errors);
    if (errors.length > 0) return;

    const game = {
        id: createId(),
        code: createGameCode(),
        name: name,
        status: GAME_STATUS.CREATED,
        startBalance: startBalance,
        roundCount: roundCount,
        currentRound: 0,
        createdAt: new Date().toISOString(),
        participants: result.participants
    };

    saveGame(game);
    showOverview(game);
}

function showOverview(game) {
    document.getElementById("overview-name").textContent = game.name;
    document.getElementById("overview-code").textContent = game.code;
    document.getElementById("overview-rounds").textContent = game.roundCount;
    document.getElementById("overview-balance").textContent = formatEuro(game.startBalance);
    document.getElementById("overview-date").textContent = formatDate(game.createdAt);
    document.getElementById("overview-count").textContent = game.participants.length;

    const status = document.getElementById("overview-status");
    status.textContent = game.status;
    status.className = "status status-" + game.status;

    const list = document.getElementById("participant-list");
    list.innerHTML = "";
    game.participants.forEach((participant, index) => {
        const row = document.createElement("tr");

        const number = document.createElement("td");
        number.textContent = index + 1;

        const name = document.createElement("td");
        name.textContent = participant.name; // textContent instead of innerHTML: safe against HTML in names

        const balance = document.createElement("td");
        balance.textContent = formatEuro(participant.balance);

        row.append(number, name, balance);
        list.appendChild(row);
    });

    document.getElementById("start-button").disabled = game.status !== GAME_STATUS.CREATED;

    createSection.hidden = true;
    overviewSection.hidden = false;
}

function startGame() {
    const game = loadGame();
    if (!game || game.status !== GAME_STATUS.CREATED) return;

    game.status = GAME_STATUS.STARTED;
    game.currentRound = 1;
    saveGame(game);
    showOverview(game);
}

function newGame() {
    if (!confirm("Are you sure you want to create a new game? The current game will be deleted.")) return;

    deleteGame();
    form.reset();
    showErrors([]);
    overviewSection.hidden = true;
    createSection.hidden = false;
}

form.addEventListener("submit", createGame);
document.getElementById("start-button").addEventListener("click", startGame);
document.getElementById("new-button").addEventListener("click", newGame);
document.getElementById("logout-button").addEventListener("click", logOut);

// If a game already exists, show the overview right away
const existingGame = loadGame();
if (existingGame) {
    showOverview(existingGame);
}
