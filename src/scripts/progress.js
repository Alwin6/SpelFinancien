const gameName = document.getElementById("game-name");
const participantList = document.getElementById("participant-list");
const overviewMessage = document.getElementById("overview-message");
const playerInfo = document.getElementById("player-info");
const playerName = document.getElementById("player-info-name");

function fetchPlayerInfo() {
    return window.game?.participants ?? [];
}

function showPlayerInfo(participant) {
    playerName.textContent = participant.name;
    playerInfo.showModal();
}

function showOverview() {
    if (!window.game) {
        overviewMessage.textContent = "No game found";
        return;
    }

    gameName.textContent = window.game.name;

    const participants = fetchPlayerInfo();
    if (participants.length === 0) {
        overviewMessage.textContent = "No players found";
        return;
    }

    participants.forEach(participant => {
        const row = participantList.insertRow();
        row.classList.add("participant-row");
        row.addEventListener("click", () => showPlayerInfo(participant));

        row.insertCell().textContent = participant.id;
        row.insertCell().textContent = participant.name;
        row.insertCell().textContent = formatEuro(participant.balance);
    });
}
document.getElementById("return-button").addEventListener("click", () => window.close());

if (requireRole(GAME_ROLE.TEACHER)) {
    showOverview();
}

