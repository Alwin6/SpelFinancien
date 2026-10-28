// Voor nu wordt er gebruikt gemaakt van een array voor de events om de logica uit te voeren. Dit kan eventueel later vervangen met iets anders.
const events = [
    {
        id: 0,
        name: "Speelgoed verkopen",
        description: "Je hebt een oud speelgoed gevonden dat je niet meer gebruikt, en je gaat het verkopen",
        choices: [
            { text: "Verkoop het speelgoed online" },
            { text: "Verkoop het speelgoed op een rommelmarkt" },
            { text: "Geef het weg aan een vriend" },
            { text: "Wachten met verkopen, misschien wordt het later meer waard" }
        ]
    },
    {
        id: 1,
        name: "Klusjes doen in de tuin",
        description: "Je hebt een paar klusjes in de tuin en gaat dit uitvoeren, hoe ga je dit doen en wat ga je ervoor vragen?",
        choices: [
            { text: "Vraag een vast bedrag per uur voor het werk" },
            { text: "Vraag een vast bedrag voor het hele werk" },
        ]
    },
    {
        id: 2,
        name: "Beleggen in aandelen",
        description: "Je hebt wat geld over en je wilt dit investeren in aandelen. Hoe ga je dit doen?",
        choices: [
            { text: "Beleg in een enkel aandeel" },
            { text: "Beleg in een aandelenfonds" },
            { text: "Beleg in een mix van aandelen en obligaties" }
        ]
    },
    {
        id: 3,
        name: "Impulsieve aankoop",
        description: "Je ziet een impulsieve aankoop die je wilt doen, maar je weet niet zeker of het een goede beslissing is. Wat ga je doen?",
        choices: [
            { text: "Doe de aankoop" },
            { text: "Verzamel meer informatie" },
            { text: "Zet de aankoop uit" }
        ]
    }
]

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

// Koppel de knoppen aan het event waar naar verwezen wordt.
document.querySelectorAll(".choice-btn").forEach(button => {
    button.addEventListener("click", () => {
        triggerEvent(Number(button.dataset.eventId));
    });
});
