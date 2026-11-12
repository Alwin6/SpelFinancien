// Variabele voor de events, wordt gevuld bij laden van de json
/** @typedef {{text: string, result: string, explanation: string, points: number, action: string, args: any[]}} EventChoice */
/** @typedef {{id: number, condition: {name: string, args: any[]}, name: string, description: string, choices: EventChoice[]}} GameEvent */

/** @type {GameEvent[]} */
let events = [];

let points = 0;

const eventDisplay = document.getElementById("event-display");
const messageDisplay = document.getElementById("event-message");
const explanationDisplay = document.getElementById("explanation-message");
const pointsDisplay = document.getElementById("points");

/** Picks a random event from the loaded event list.
 * @returns {GameEvent | undefined}
 */
function fetchRandomEvent() {
    const availableEvents = events.filter(isEventAvailable)
    const randomIndex = Math.floor(Math.random() * availableEvents.length);
    return availableEvents[randomIndex];
}

/** Displays a random event and its available choices. */
function triggerEvent() {
    const event = fetchRandomEvent();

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
        button.addEventListener("click", () => selectChoice(choice));
        eventDisplay.appendChild(button);
    });
}

/** Shows a message to the player.
 * @param {string} message
 */
function showMessages(message, explanation) {
    messageDisplay.textContent = message;
    explanationDisplay.textContent = explanation;
}

/** Adds an amount to the player's points.
 * @param {number} amount
 */
function addPoints(amount) {
    points += amount;
    pointsDisplay.textContent = points;
}

/** Applies the result of the player's choice.
 * @param {EventChoice} choice
 */
function selectChoice(choice) {
    addPoints(choice.points ?? 0);
    runAction(choice);
    showMessages("Het resultaat: " + choice.result, "De uitleg: " + choice.explanation);

    eventDisplay.querySelectorAll(".choice-btn").forEach(button => {
        button.disabled = true;
    });
}

/** Fetches the event data from events.json.
 * @returns {Promise<GameEvent[]>}
 */
async function loadEvents() {
    const response = await fetch("events.json");

    if (!response.ok) {
        throw new Error("Events konden niet geladen worden (status " + response.status + ")");
    }

    return response.json();
}

/** Loads events and connects the event button. */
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
