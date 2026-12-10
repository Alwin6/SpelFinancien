// BE-1: Teacher creates a game

requireRole("teacher");

const form = document.getElementById("game-form");
const errorMessage = document.getElementById("error-message");
const createSection = document.getElementById("create-game");
const overviewSection = document.getElementById("game-overview");
const networkStatus = document.getElementById("network-status");
const MIN_ROUNDS = 1;
const MAX_ROUNDS = 52;
let classroomHost = null;
let hostStarting = false;

document.querySelectorAll("#round-count, #overview-rounds").forEach(input => {
    input.min = MIN_ROUNDS;
    input.max = MAX_ROUNDS;
});

/** @param {string[]} errors */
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

    window.game = {
        id: createId(),
        code: createGameCode(),
        name: name,
        status: GAME_STATUS.CREATED,
        startBalance: startBalance,
        roundCount: roundCount,
        currentRound: 0,
        createdAt: new Date().toISOString(),
        goals: window.createDefaultGoals(),
        participants: []
    };

    if (!saveGame()) {
        showErrors(["Could not save the game. Check browser storage and try again."]);
        return;
    }
    showOverview(window.game);
    startClassroomRoom();
}

/** @param {Game} game */
function showOverview(game) {
    const editable = game.status === GAME_STATUS.CREATED;
    document.getElementById("overview-name").value = game.name;
    document.getElementById("overview-code").textContent = game.code;
    document.getElementById("overview-rounds").value = game.roundCount;
    document.getElementById("overview-balance").value = game.startBalance;
    document.getElementById("overview-date").textContent = formatDate(game.createdAt);
    document.getElementById("overview-name").disabled = !editable;
    document.getElementById("overview-rounds").disabled = !editable;
    document.getElementById("overview-balance").disabled = !editable;
    document.getElementById("save-changes-button").disabled = !editable;
    document.getElementById("overview-error").hidden = true;

    const status = document.getElementById("overview-status");
    status.textContent = game.status;
    status.className = "status status-" + game.status;

    renderParticipants();

    document.getElementById("start-button").disabled = game.status !== GAME_STATUS.CREATED || !classroomHost;
    document.getElementById("start-button").hidden = game.status !== GAME_STATUS.CREATED;
    document.getElementById("pause-button").hidden = game.status !== GAME_STATUS.STARTED;
    document.getElementById("resume-button").hidden = game.status !== GAME_STATUS.PAUSED;

    createSection.hidden = true;
    overviewSection.hidden = false;
}

function renderParticipants() {
    if (!window.game) return;

    document.getElementById("overview-count").textContent = window.game.participants.length;
    const list = document.getElementById("participant-list");
    list.replaceChildren();
    window.game.participants.forEach((participant, index) => {
        const row = document.createElement("tr");
        const number = document.createElement("td");
        number.textContent = index + 1;
        const name = document.createElement("td");
        name.textContent = participant.name;
        const balance = document.createElement("td");
        balance.textContent = formatEuro(participant.balance);
        const points = document.createElement("td");
        points.textContent = participant.points;
        row.append(number, name, balance, points);
        list.appendChild(row);
    });
}

async function startClassroomRoom() {
    if (!window.game || classroomHost || hostStarting) return;

    const gameId = window.game.id;
    hostStarting = true;
    networkStatus.textContent = "Starting the room...";
    try {
        const { startClassroomHost } = await import("./classroom-network.js");
        const host = await startClassroomHost({
            onStatus: message => {
                networkStatus.textContent = message;
            },
            onChange: () => renderParticipants()
        });
        if (!window.game || window.game.id !== gameId) {
            host.close();
            return;
        }
        classroomHost = host;
        showOverview(window.game);
    } catch (error) {
        networkStatus.textContent = `Could not start the room: ${error.message}`;
        document.getElementById("overview-error").textContent = "The room could not start. Check the network connection and make sure another teacher tab is not hosting this game.";
        document.getElementById("overview-error").hidden = false;
    } finally {
        hostStarting = false;
    }
}

/** @returns {boolean} Whether the changes were saved. */
function saveOverviewChanges() {
    const nameInput = document.getElementById("overview-name");
    const roundCountInput = document.getElementById("overview-rounds");
    const balanceInput = document.getElementById("overview-balance");
    if (!nameInput.reportValidity() || !roundCountInput.reportValidity() || !balanceInput.reportValidity()) return false;

    const updatedGame = {
        ...window.game,
        name: nameInput.value.trim(),
        roundCount: Number(roundCountInput.value),
        startBalance: Number(balanceInput.value)
    };
    const overviewError = document.getElementById("overview-error");

    const previousGame = window.game;
    window.game = updatedGame;
    if (!saveGame()) {
        window.game = previousGame;
        overviewError.textContent = "Could not save changes.";
        overviewError.hidden = false;
        return false;
    }

    showOverview(window.game);
    classroomHost?.broadcastState();
    return true;
}

document.getElementById("copy-game-code").addEventListener("click", async event => {
    const button = event.currentTarget;
    try {
        await navigator.clipboard.writeText(window.game.code);
        button.textContent = "✓";
        button.title = "Copied";
        setTimeout(() => {
            button.textContent = "⧉";
            button.title = "Copy game code";
        }, 1500);
    } catch (error) {
        console.error("Could not copy game code.", error);
    }
});

function startGame() {
    if (!window.game || window.game.status !== GAME_STATUS.CREATED) return;
    if (!saveOverviewChanges()) return;

    window.game.status = GAME_STATUS.STARTED;
    window.game.currentRound = 1;
    if (!saveGame()) {
        window.game.status = GAME_STATUS.CREATED;
        window.game.currentRound = 0;
        const overviewError = document.getElementById("overview-error");
        overviewError.textContent = "Could not save the game.";
        overviewError.hidden = false;
        return;
    }
    classroomHost?.broadcastState();
    showErrors([]);
    showOverview(window.game);
}

/** Changes the game status, saves it and notifies the students.
 * @param {GameStatus} status
 */
function changeGameStatus(status) {
    const previousStatus = window.game.status;
    window.game.status = status;
    if (!saveGame()) {
        window.game.status = previousStatus;
        const overviewError = document.getElementById("overview-error");
        overviewError.textContent = "Could not save the game.";
        overviewError.hidden = false;
        return;
    }
    classroomHost?.broadcastState();
    showOverview(window.game);
}

// BE-3: Teacher pauses the game to give an explanation
function pauseGame() {
    if (!window.game || window.game.status !== GAME_STATUS.STARTED) return;
    changeGameStatus(GAME_STATUS.PAUSED);
}

// BE-4: Teacher resumes the game from the saved game state
function resumeGame() {
    if (!window.game || window.game.status !== GAME_STATUS.PAUSED) return;
    changeGameStatus(GAME_STATUS.STARTED);
}

function newGame() {
    if (!confirm("Are you sure you want to create a new game? The current game will be deleted.")) return;

    classroomHost?.close();
    classroomHost = null;
    networkStatus.textContent = "No room is running.";
    deleteGame();
    form.reset();
    showErrors([]);
    overviewSection.hidden = true;
    createSection.hidden = false;
}

function finishGame() {
    if (!window.game || window.game.status !== GAME_STATUS.STARTED) return;
    if (!confirm("Are you sure you want to end the game? Students can no longer make decisions.")) return;
    changeGameStatus(GAME_STATUS.FINISHED);
}


function goToProgress() {
    window.open("progress.html");
}

form.addEventListener("submit", createGame);
document.getElementById("start-button").addEventListener("click", startGame);
document.getElementById("pause-button").addEventListener("click", pauseGame);
document.getElementById("resume-button").addEventListener("click", resumeGame);
document.getElementById("save-changes-button").addEventListener("click", saveOverviewChanges);
document.getElementById("new-button").addEventListener("click", newGame);
document.getElementById("logout-button").addEventListener("click", logOut);
document.getElementById("progress-button").addEventListener("click", goToProgress);
document.getElementById("finish-button").addEventListener("click", finishGame);

// If a game already exists, show the overview right away
if (window.game) {
    showOverview(window.game);
    startClassroomRoom();
}

window.addEventListener("beforeunload", () => classroomHost?.close(), { once: true });
