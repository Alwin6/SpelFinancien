const student = requireRole(GAME_ROLE.STUDENT);
const connectionStatus = document.getElementById("connection-status");
const gameTitle = document.getElementById("game-title");
const gameRound = document.getElementById("game-round");
const eventButton = document.getElementById("event-btn");
const finishBanner = document.getElementById("finish-banner");

eventButton.disabled = true;

function updateGame(game) {
    window.classroomGame = game;
    gameTitle.textContent = game.name;
    gameRound.textContent = game.status === "started"
        ? `Round ${game.currentRound} of ${game.roundCount}`
        : `Game status: ${game.status}`;
    eventButton.disabled = game.status !== "started";
    finishBanner.hidden = game.status !== "finished";
    window.dispatchEvent(new CustomEvent("classroom-message", {
        detail: { type: "game:state", payload: game }
    }));
}

window.classroomSessionReady = (async () => {
    if (!student || !student.code || !student.name) {
        return null;
    }

    connectionStatus.textContent = "Connecting to the teacher...";
    try {
        const { joinClassroom } = await import("./classroom-network.js");
        const session = await joinClassroom({
            code: student.code,
            name: student.name,
            participantId: student.id,
            onStatus: message => {
                connectionStatus.textContent = message;
            },
            onMessage: message => {
                if (message.type === "game:state") {
                    updateGame(message.payload);
                } else if (message.type === "event:result") {
                    document.getElementById("points").textContent = formatEuro(message.payload.balance);
                }
                window.dispatchEvent(new CustomEvent("classroom-message", { detail: message }));
            }
        });

        saveUser({ ...student, id: session.participant.id });
        document.getElementById("student-name-display").textContent = session.participant.name;
        document.getElementById("points").textContent = formatEuro(session.participant.balance);
        updateGame(session.game);
        window.classroomSession = session;
        window.addEventListener("beforeunload", () => session.close(), { once: true });
        return session;
    } catch (error) {
        connectionStatus.textContent = `Could not join the room: ${error.message}`;
        eventButton.disabled = true;
        return null;
    }
})();

document.getElementById("logout-button").addEventListener("click", logOut);