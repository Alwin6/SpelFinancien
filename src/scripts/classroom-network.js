import { connectToServer, createServer } from "../../networktesting/peer-network.js";

const MESSAGE_VERSION = 1;

function createMessage(type, payload, gameId) {
    return {
        version: MESSAGE_VERSION,
        type,
        ...(gameId ? { gameId } : {}),
        payload
    };
}

function isMessage(message) {
    return message !== null
        && typeof message === "object"
        && message.version === MESSAGE_VERSION
        && typeof message.type === "string"
        && message.payload !== null
        && typeof message.payload === "object";
}

/** Starts the teacher-owned room and handles student messages. */
export async function startClassroomHost({ onStatus = () => {}, onChange = () => {} } = {}) {
    let game = window.game;
    if (!game) {
        throw new Error("Create a game before starting its room.");
    }

    const response = await fetch("events.json");
    if (!response.ok) {
        throw new Error(`Could not load game events (status ${response.status}).`);
    }
    const events = await response.json();
    if (!Array.isArray(events)) {
        throw new Error("Game events have an invalid format.");
    }

    const server = await createServer({ id: game.code });
    const participantByClient = new Map();
    const pendingEvents = new Map();

    function send(client, type, payload = {}) {
        if (client.isOpen) {
            client.send(createMessage(type, payload, game.id));
        }
    }

    function rejectJoin(client, reason) {
        send(client, "student:join-rejected", { reason });
    }

    function handleJoin(client, payload) {
        if (typeof payload.code !== "string" || payload.code.trim().toUpperCase() !== game.code) {
            rejectJoin(client, "That game code does not match this room.");
            return;
        }

        const name = typeof payload.name === "string" ? payload.name.trim() : "";
        if (!name || name.length > 100) {
            rejectJoin(client, "Enter a name between 1 and 100 characters.");
            return;
        }

        let participant;
        if (payload.participantId) {
            participant = game.participants.find(candidate => candidate.id === payload.participantId);
            if (!participant || participant.name.toLowerCase() !== name.toLowerCase()) {
                rejectJoin(client, "This saved student session is not in this game.");
                return;
            }
        } else {
            participant = game.participants.find(candidate =>
                candidate.name.toLowerCase() === name.toLowerCase()
            );
            if (!participant && game.status !== "created") {
                rejectJoin(client, "This game has already started; new students cannot join.");
                return;
            }
            if (!participant) {
                participant = {
                    id: window.createId(),
                    name,
                    balance: game.startBalance
                };
                game.participants.push(participant);
                if (!window.saveGame()) {
                    game.participants.pop();
                    rejectJoin(client, "The teacher could not save your place in the game.");
                    return;
                }
                onChange(game);
            }
        }

        participantByClient.set(client.id, participant.id);
        send(client, "student:join-accepted", {
            participant,
            game: {
                id: game.id,
                name: game.name,
                status: game.status,
                currentRound: game.currentRound,
                roundCount: game.roundCount
            }
        });
    }

    function handleEventRequest(client) {
        if (game.status === "paused") {
            send(client, "server:error", { reason: "The game is paused by the teacher." });
            return;
        }
        if (game.status === "finished") {
            send(client, "server:error", { reason: "The game has been stopped by the teacher." });
            return;
        }
        if (game.status !== "started") {
            send(client, "server:error", { reason: "The game has not started yet." });
            return;
        }
        if (pendingEvents.has(client.id)) {
            send(client, "server:error", { reason: "Finish your current event first." });
            return;
        }
        if (typeof window.isEventAvailable !== "function") {
            send(client, "server:error", { reason: "The teacher could not check event conditions." });
            return;
        }

        const availableEvents = events.filter(window.isEventAvailable);
        if (availableEvents.length === 0) {
            send(client, "server:error", { reason: "There are no game events available right now." });
            return;
        }

        const event = availableEvents[Math.floor(Math.random() * availableEvents.length)];
        if (!event || !Array.isArray(event.choices) || event.choices.length === 0) {
            send(client, "server:error", { reason: "The selected game event is invalid." });
            return;
        }

        pendingEvents.set(client.id, event.id);
        send(client, "event:assigned", {
            event: {
                id: event.id,
                name: event.name,
                description: event.description,
                choices: event.choices.map((choice, index) => ({
                    id: String(index),
                    text: choice.text
                }))
            }
        });
    }

    function handleChoice(client, payload) {
        if (game.status !== "started") {
            send(client, "server:error", { reason: "The game is paused by the teacher. Wait until it resumes." });
            return;
        }

        const eventId = pendingEvents.get(client.id);
        if (eventId === undefined || payload.eventId !== eventId || typeof payload.choiceId !== "string") {
            pendingEvents.delete(client.id);
            send(client, "server:error", { reason: "That choice is no longer active." });
            return;
        }

        if (game.status !== "started") {
            send(client, "server:error", { reason: "The game has been stopped by the teacher." });
            return;
        }

        const event = events.find(candidate => candidate.id === eventId);
        const choiceIndex = Number(payload.choiceId);
        if (!event || !Number.isInteger(choiceIndex)
            || String(choiceIndex) !== payload.choiceId
            || choiceIndex < 0
            || choiceIndex >= event.choices.length) {
            pendingEvents.delete(client.id);
            send(client, "server:error", { reason: "That event choice is invalid." });
            return;
        }

        const participantId = participantByClient.get(client.id);
        const participant = game.participants.find(candidate => candidate.id === participantId);
        const choice = event.choices[choiceIndex];
        if (!participant || typeof participant.balance !== "number" || !Number.isFinite(participant.balance)) {
            pendingEvents.delete(client.id);
            send(client, "server:error", { reason: "Could not apply that event choice." });
            return;
        }

        const previousBalance = participant.balance;
        const previousItems = Array.isArray(participant.items) ? [...participant.items] : null;
        const previousDebts = Array.isArray(participant.debts)
            ? participant.debts.map(debt => ({ ...debt }))
            : null;
        participant.items = previousItems || [];
        participant.debts = previousDebts || [];

        let points;
        try {
            if (typeof window.applyEventAction !== "function") {
                throw new Error("The teacher could not apply event actions.");
            }
            points = (choice.points ?? 0) + window.applyEventAction(choice, participant);
            if (!Number.isFinite(points)) {
                throw new Error("The event choice produced an invalid balance change.");
            }
            participant.balance += points;
            if (!Number.isFinite(participant.balance)) {
                throw new Error("The event choice produced an invalid balance.");
            }
        } catch (error) {
            participant.balance = previousBalance;
            if (previousItems) participant.items = previousItems;
            else delete participant.items;
            if (previousDebts) participant.debts = previousDebts;
            else delete participant.debts;
            pendingEvents.delete(client.id);
            console.error("Could not apply event choice.", error);
            send(client, "server:error", { reason: error.message });
            return;
        }

        if (!window.saveGame()) {
            participant.balance = previousBalance;
            if (previousItems) participant.items = previousItems;
            else delete participant.items;
            if (previousDebts) participant.debts = previousDebts;
            else delete participant.debts;
            pendingEvents.delete(client.id);
            send(client, "server:error", { reason: "The teacher could not save your result." });
            return;
        }

        pendingEvents.delete(client.id);
        onChange(game);
        send(client, "event:result", {
            result: choice.result || "",
            explanation: choice.explanation || "",
            points,
            balance: participant.balance
        });
    }

    server.on("connection", client => {
        onStatus(`${server.clients.size} student(s) connected.`);
        client.on("close", () => {
            participantByClient.delete(client.id);
            pendingEvents.delete(client.id);
            onStatus(`${server.clients.size} student(s) connected.`);
        });
    });

    server.on("message", (message, client) => {
        if (!isMessage(message)) {
            send(client, "server:error", { reason: "The message format is invalid." });
            return;
        }

        if (message.type === "student:join") {
            handleJoin(client, message.payload);
            return;
        }

        if (message.gameId !== game.id || !participantByClient.has(client.id)) {
            send(client, "server:error", { reason: "Join this game before sending actions." });
            return;
        }

        if (message.type === "student:event-request") {
            handleEventRequest(client);
        } else if (message.type === "student:choose") {
            handleChoice(client, message.payload);
        } else {
            send(client, "server:error", { reason: "That message type is not supported." });
        }
    });

    server.on("error", error => {
        console.error("Classroom room error.", error);
        onStatus(`Room error: ${error.message}`);
    });
    server.on("disconnected", () => {
        onStatus("Room signaling disconnected. New students may not be able to join.");
    });

    onStatus(`Room "${server.id}" is ready. 0 students connected.`);

    return {
        broadcastState() {
            if (!window.game || window.game.id !== game.id) {
                return;
            }
            game = window.game;
            server.broadcast(createMessage("game:state", {
                name: game.name,
                status: game.status,
                currentRound: game.currentRound,
                roundCount: game.roundCount
            }, game.id));
        },
        close() {
            server.close();
        }
    };
}

/** Connects a student, joins the room, and returns a typed send function. */
export async function joinClassroom({ code, name, participantId, onMessage, onStatus = () => {} }) {
    const client = await connectToServer(code);
    onStatus(`Connected to room "${code}". Joining...`);

    return new Promise((resolve, reject) => {
        let settled = false;
        let gameId;
        const timeout = setTimeout(() => fail(new Error("The teacher did not respond to the join request.")), 15000);

        function fail(error) {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            client.close();
            reject(error);
        }

        client.on("message", message => {
            if (!isMessage(message)) {
                return;
            }
            if (message.type === "student:join-rejected") {
                fail(new Error(message.payload.reason || "The teacher rejected the join request."));
                return;
            }
            if (message.type === "student:join-accepted" && !settled) {
                settled = true;
                clearTimeout(timeout);
                gameId = message.gameId;
                onStatus("Connected to the game.");
                resolve({
                    client,
                    participant: message.payload.participant,
                    game: message.payload.game,
                    send(type, payload = {}) {
                        client.send(createMessage(type, payload, gameId));
                    },
                    close() {
                        client.close();
                    }
                });
                return;
            }
            if (settled && message.gameId === gameId && onMessage) {
                onMessage(message);
            }
        });

        client.on("close", () => {
            if (!settled) {
                fail(new Error("The connection to the teacher closed before joining."));
            } else {
                onStatus("Disconnected from the teacher. Reload this page to reconnect.");
            }
        });

        client.on("error", error => {
            if (!settled) {
                fail(error);
            } else {
                onStatus(`Connection error: ${error.message}`);
            }
        });

        try {
            client.send(createMessage("student:join", {
                code,
                name,
                participantId
            }));
        } catch (error) {
            fail(error);
        }
    });
}
