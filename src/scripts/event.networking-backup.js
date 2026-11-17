// BACKUP
const eventDisplay = document.getElementById("event-display");
const messageDisplay = document.getElementById("event-message");

function showMessage(message) {
    messageDisplay.textContent = message;
}

function displayEvent(event, session) {
    eventDisplay.replaceChildren();
    showMessage("");

    const title = document.createElement("h2");
    title.textContent = event.name;
    const description = document.createElement("p");
    description.textContent = event.description;
    eventDisplay.append(title, description);

    event.choices.forEach(choice => {
        const button = document.createElement("button");
        button.classList.add("choice-btn");
        button.textContent = choice.text;
        button.addEventListener("click", () => {
            eventDisplay.querySelectorAll(".choice-btn").forEach(choiceButton => {
                choiceButton.disabled = true;
            });
            try {
                session.send("student:choose", {
                    eventId: event.id,
                    choiceId: choice.id
                });
            } catch (error) {
                showMessage(`Could not send your choice: ${error.message}`);
            }
        });
        eventDisplay.appendChild(button);
    });
}

async function initializeEvents() {
    const session = await window.classroomSessionReady;
    if (!session) {
        return;
    }

    document.getElementById("event-btn").addEventListener("click", () => {
        document.getElementById("event-btn").disabled = true;
        showMessage("Waiting for an event...");
        try {
            session.send("student:event-request");
        } catch (error) {
            showMessage(`Could not request an event: ${error.message}`);
            document.getElementById("event-btn").disabled = window.classroomGame.status !== "started";
        }
    });

    window.addEventListener("classroom-message", event => {
        const message = event.detail;
        if (message.type === "event:assigned") {
            displayEvent(message.payload.event, session);
        } else if (message.type === "event:result") {
            showMessage(`Result: ${message.payload.result} Balance: ${formatEuro(message.payload.balance)}`);
            document.getElementById("event-btn").disabled = window.classroomGame.status !== "started";
        } else if (message.type === "server:error") {
            eventDisplay.replaceChildren();
            showMessage(message.payload.reason);
            document.getElementById("event-btn").disabled = window.classroomGame.status !== "started";
        } else if (message.type === "game:state" && message.payload.status !== "started") {
            document.getElementById("event-btn").disabled = true;
        }
    });
}

initializeEvents();
