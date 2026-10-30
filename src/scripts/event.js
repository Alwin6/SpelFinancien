// Variabele voor de events, wordt gevuld bij lade van de json
let events = [];

const eventDisplay = document.getElementById("event-display");
const messageDisplay = document.getElementById("event-message");

// Zoek event op met id en toon de inhoud van het event met de keuzes
function triggerEvent(eventId) {
    const event = events.find(e => e.id === eventId);

    if (!event) {
        showMessages("Event " + eventId + "bestaat niet");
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

    // 1 knop per keuze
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

// Wordt aangeroepen wanneer de leerling een keuze maakt
function selectChoice(event, choice) {
    showMessages("Je hebt gekozen voor: " + choice.text);

    eventDisplay.querySelectorAll(".choice-btn").forEach(button => {
        button.disabled = true;
    });

    // Misschien later logica toevoegen over gevolgen, bijvoorbeeld leerling krijgt of verliest geld.
}

// Fetcht de json met events
async function loadEvents() {
    const response = await fetch("events.json");

    if (!response.ok) {
        throw new Error("Events konden niet geladen worden (status " + response.status + ")");
    }

    return response.json();
}

// Initialiaseren van de events en toevoegen aan de knoppen
async function init() {
    try {
        events = await loadEvents();
    } catch (error) {
        showMessages("Events laden mislukt: " + error.message);
        return;
    }

    document.querySelectorAll(".choice-btn").forEach(button => {
        button.addEventListener("click", () => {
            triggerEvent(Number(button.dataset.eventId));
        });
    });
}

init();
