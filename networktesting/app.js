import { connectToServer, createServer } from "./peer-network.js";

const status = document.querySelector("#status");
const serverIdInput = document.querySelector("#server-id");
const startServerButton = document.querySelector("#start-server");
const connectClientButton = document.querySelector("#connect-client");
const messages = document.querySelector("#messages");
const messageInput = document.querySelector("#message");
const sendButton = document.querySelector("#send");
let server;
let client;

function setStatus(message) {
  status.textContent = message;
}

function addMessage(message) {
  const line = document.createElement("p");
  line.textContent = message;
  messages.append(line);
  messages.scrollTop = messages.scrollHeight;
}

function setMessagingEnabled(enabled) {
  messageInput.disabled = !enabled;
  sendButton.disabled = !enabled;
}

if (globalThis.Peer) {
  startServerButton.disabled = false;
  connectClientButton.disabled = false;
  setStatus("Choose whether this page is the server or a client.");
} else {
  setStatus("Could not load PeerJS. Check your internet connection and reload.");
}

startServerButton.addEventListener("click", async () => {
  const id = serverIdInput.value.trim();
  if (!id) {
    setStatus("Enter a server name first.");
    return;
  }

  startServerButton.disabled = true;
  connectClientButton.disabled = true;
  setStatus("Starting server...");
  try {
    server = await createServer({ id });
    server.on("connection", (connectedClient) => {
      addMessage(`Client connected: ${connectedClient.id}`);
      connectedClient.on("message", (message) => {
        addMessage(`Client ${connectedClient.id}: ${String(message)}`);
        connectedClient.send(`Server received: ${String(message)}`);
      });
      connectedClient.on("close", () => addMessage(`Client disconnected: ${connectedClient.id}`));
      setMessagingEnabled(true);
      setStatus(`${server.clients.size} client(s) connected.`);
    });
    server.on("disconnect", () => {
      setStatus(`${server.clients.size} client(s) connected.`);
      setMessagingEnabled(server.clients.size > 0);
    });
    server.on("error", (error) => setStatus(`Server error: ${error.message}`));
    setStatus(`Server "${server.id}" is ready for clients.`);
    addMessage(`Server started: ${server.id}`);
  } catch (error) {
    startServerButton.disabled = false;
    connectClientButton.disabled = false;
    setStatus(`Could not start server: ${error.message}`);
  }
});

connectClientButton.addEventListener("click", async () => {
  const serverId = serverIdInput.value.trim();
  if (!serverId) {
    setStatus("Enter the server name first.");
    return;
  }

  startServerButton.disabled = true;
  connectClientButton.disabled = true;
  setStatus("Connecting...");
  try {
    client = await connectToServer(serverId);
    client.on("message", (message) => addMessage(`Server: ${String(message)}`));
    client.on("close", () => {
      setStatus("Disconnected from server.");
      setMessagingEnabled(false);
    });
    client.on("error", (error) => setStatus(`Client error: ${error.message}`));
    setMessagingEnabled(true);
    setStatus(`Connected to "${serverId}".`);
    addMessage(`Connected to server: ${serverId}`);
  } catch (error) {
    startServerButton.disabled = false;
    connectClientButton.disabled = false;
    setStatus(`Could not connect: ${error.message}`);
  }
});

document.querySelector("#message-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const message = messageInput.value.trim();
  if (!message) {
    return;
  }

  try {
    if (server) {
      server.broadcast(message);
      addMessage(`Server to all clients: ${message}`);
    } else if (client) {
      client.send(message);
      addMessage(`You: ${message}`);
    } else {
      return;
    }
    messageInput.value = "";
    messageInput.focus();
  } catch (error) {
    setStatus(error.message);
  }
});
