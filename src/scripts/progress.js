const gameName = document.getElementById("game-name");
const participantList = document.getElementById("participant-list");
const overviewMessage = document.getElementById("overview-message");

const playerInfo = document.getElementById("player-info");
const playerName = document.getElementById("player-info-name");
const playerDifference = document.getElementById("player-info-difference");
const playerRank = document.getElementById("player-info-rank");
const playerRound = document.getElementById("player-info-round");

function fetchPlayerInfo() {
    return window.game?.participants ?? [];
}

function showPlayerInfo(participant) {
    const participants = fetchPlayerInfo();

    playerName.textContent = participant.name;
    playerDifference.textContent = formatEuro(participant.balance - window.game.startBalance);
    playerRank.textContent = `${participants.filter(p => p.balance > participant.balance).length + 1} van ${participants.length}`;
    playerRound.textContent = `${window.game.currentRound} van ${window.game.roundCount}`;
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

