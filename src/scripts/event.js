// Variabele voor de events, wordt gevuld bij laden van de json
let events = [];

let points = 0;

const eventDisplay = document.getElementById("event-display");
const messageDisplay = document.getElementById("event-message");
const pointsDisplay = document.getElementById("points");

// Kiest een event uit de json lijst en koppelt aan de knop
function fetchEvent() {
    const randomIndex = Math.floor(Math.random() * events.length);
    return events[randomIndex];
}

// Zoek event op met id en toon de inhoud van het event met de keuzes
function triggerEvent() {
    const event = fetchEvent();

    if (!event) {
        showMessages("Geen events beschikbaar.");
        return;
    }

    // Weghalen van vorige event en melding
    eventDisplay.innerHTML = "";
    showMessages("");

    const title = document.createElement("h2");
    title.textContent = event.name;

    const description = document.createElement("p");
    description.textContent = event.description;

    eventDisplay.appendChild(title);
    eventDisplay.appendChild(description);

    // Knoppen voor de keuzes aanmaken en laten zien
    event.choices.forEach(choice => {
        const button = document.createElement("button");
        button.classList.add("choice-btn");
        button.textContent = choice.text;
        button.addEventListener("click", () => selectChoice(event, choice));
        eventDisplay.appendChild(button);
    });
}

// Toont de melding aan de speler
function showMessages(message) {
    messageDisplay.textContent = message;
}

// Wijzigt het aantal punten van de speler
function changePoints(amount) {
    points += amount;
    pointsDisplay.textContent = points;
}

// Wordt aangeroepen wanneer de leerling een keuze maakt
function selectChoice(event, choice) {
    changePoints(choice.points);
    showMessages("Je hebt gekozen voor: " + choice.text);

    eventDisplay.querySelectorAll(".choice-btn").forEach(button => {
        button.disabled = true;
    });
}

// Fetcht de json met events
async function loadEvents() {
    const response = await fetch("events.json");

    if (!response.ok) {
        throw new Error("Events konden niet geladen worden (status " + response.status + ")");
    }

    return response.json();
}

// Initialiaseren van de events en toevoegen aan de knop
async function init() {
    try {
        events = await loadEvents();
    } catch (error) {
        showMessages("Events laden mislukt: " + error.message);
        return;
    }

    document.getElementById("event-btn").addEventListener("click", triggerEvent);
}

init();
