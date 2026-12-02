const eventDisplay = document.getElementById("event-display");
const eventChoices = document.getElementById("event-choices");
const messageDisplay = document.getElementById("event-message");
const explanationDisplay = document.getElementById("explanation-message");

function showMessages(message, explanation = "") {
    messageDisplay.textContent = message;
    explanationDisplay.textContent = explanation;
}

function displayEvent(event, session) {
    eventDisplay.replaceChildren();
    eventChoices.replaceChildren();
    delete eventChoices.dataset.choiceSent;
    showMessages("");

    const title = document.createElement("h2");
    title.textContent = event.name;
    const description = document.createElement("p");
    description.textContent = event.description;
    eventDisplay.append(title, description);

    event.choices.forEach((choice, index) => {
        const button = document.createElement("button");
        button.classList.add(
            "choice-btn",
            "choice",
            `choice-color-${(index % 4) + 1}`
        );
        button.textContent = choice.text;
        button.disabled = window.classroomGame?.status === GAME_STATUS.PAUSED;
        button.addEventListener("click", () => {
            eventChoices.dataset.choiceSent = "true";
            eventChoices.querySelectorAll(".choice-btn").forEach(choiceButton => {
                choiceButton.disabled = true;
            });
            try {
                session.send("student:choose", {
                    eventId: event.id,
                    choiceId: choice.id
                });
            } catch (error) {
                showMessages(`Could not send your choice: ${error.message}`);
            }
        });
        eventChoices.appendChild(button);
    });
}

async function initializeEvents() {
    const eventButton = document.getElementById("event-btn");
    const session = await window.classroomSessionReady;
    if (!session) return;

    eventButton.addEventListener("click", () => {
        eventButton.disabled = true;
        showMessages("Waiting for an event...");
        try {
            session.send("student:event-request");
        } catch (error) {
            showMessages(`Could not request an event: ${error.message}`);
            eventButton.disabled = window.classroomGame.status !== "started";
        }
    });

    window.addEventListener("classroom-message", event => {
        const message = event.detail;
        if (message.type === "event:assigned") {
            displayEvent(message.payload.event, session);
        } else if (message.type === "event:result") {
            showMessages(
                `Het resultaat: ${message.payload.result}`,
                `De uitleg: ${message.payload.explanation}`
            );
            eventButton.disabled = window.classroomGame.status !== "started";
        } else if (message.type === "server:error" && window.classroomGame.status === GAME_STATUS.PAUSED) {
            // The teacher keeps an open event during a pause, so keep it on screen
            delete eventChoices.dataset.choiceSent;
            showMessages(message.payload.reason);
        } else if (message.type === "server:error") {
            eventDisplay.replaceChildren();
            eventChoices.replaceChildren();
            showMessages(message.payload.reason);
            eventButton.disabled = window.classroomGame.status !== "started";
        } else if (message.type === "game:state" && message.payload.status !== "started") {
            eventButton.disabled = true;
            eventChoices.querySelectorAll(".choice-btn").forEach(choiceButton => {
                choiceButton.disabled = true;
            });
        } else if (message.type === "game:state" && message.payload.status === "started") {
            // Let the student finish an open event that was interrupted by a pause
            const openChoices = eventChoices.querySelectorAll(".choice-btn");
            if (openChoices.length > 0 && eventChoices.dataset.choiceSent !== "true") {
                openChoices.forEach(choiceButton => {
                    choiceButton.disabled = false;
                });
                eventButton.disabled = true;
            }
        }
    });
}

initializeEvents();
