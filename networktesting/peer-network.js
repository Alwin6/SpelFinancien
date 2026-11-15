class Events {
  constructor() {
    this.listeners = new Map();
  }

  on(event, callback) {
    if (typeof callback !== "function") {
      throw new TypeError("Event callback must be a function.");
    }

    const callbacks = this.listeners.get(event) || new Set();
    callbacks.add(callback);
    this.listeners.set(event, callbacks);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    this.listeners.get(event)?.delete(callback);
  }

  emit(event, ...args) {
    for (const callback of this.listeners.get(event) || []) {
      callback(...args);
    }
  }
}

class DataConnection extends Events {
  constructor(connection, remoteId) {
    super();
    this.connection = connection;
    this.id = remoteId;
    this.isOpen = false;
    this.isClosed = false;

    connection.on("open", () => {
      this.isOpen = true;
      this.emit("open");
    });
    connection.on("data", (data) => this.emit("message", data));
    connection.on("close", () => this.finish());
    connection.on("error", (error) => this.emit("error", error));
  }

  finish() {
    if (this.isClosed) {
      return;
    }
    this.isClosed = true;
    this.isOpen = false;
    this.emit("close");
  }

  send(data) {
    if (!this.isOpen) {
      throw new Error("Cannot send: the connection is not open.");
    }
    this.connection.send(data);
  }

  close() {
    this.connection.close();
  }
}

class Server extends Events {
  constructor(peer) {
    super();
    this.peer = peer;
    this.clients = new Map();

    peer.on("connection", (connection) => this.accept(connection));
    peer.on("disconnected", () => this.emit("disconnected"));
    peer.on("close", () => {
      this.clients.clear();
      this.emit("close");
    });
    peer.on("error", (error) => this.emit("error", error));
  }

  get id() {
    return this.peer.id;
  }

  accept(connection) {
    const client = new DataConnection(connection, connection.peer);

    client.on("open", () => {
      this.clients.set(client.id, client);
      this.emit("connection", client);
    });
    client.on("message", (message) => this.emit("message", message, client));
    client.on("close", () => {
      this.clients.delete(client.id);
      this.emit("disconnect", client);
    });
    client.on("error", (error) => this.emit("error", error, client));
  }

  sendTo(clientId, data) {
    const client = this.clients.get(clientId);
    if (!client) {
      throw new Error(`No connected client with ID "${clientId}".`);
    }
    client.send(data);
  }

  broadcast(data) {
    for (const client of this.clients.values()) {
      if (client.isOpen) {
        client.send(data);
      }
    }
  }

  close() {
    this.peer.destroy();
  }
}

class Client extends DataConnection {
  constructor(peer, connection, serverId) {
    super(connection, serverId);
    this.peer = peer;

    peer.on("disconnected", () => this.emit("disconnected"));
    peer.on("close", () => this.finish());
    peer.on("error", (error) => this.emit("error", error));
  }

  close() {
    this.connection.close();
    this.peer.destroy();
  }
}

function createPeer(id, options = {}) {
  if (!globalThis.Peer) {
    return Promise.reject(new Error("PeerJS is not loaded. Load PeerJS before importing this library."));
  }

  return new Promise((resolve, reject) => {
    const peer = new globalThis.Peer(id, options);
    const onOpen = () => {
      peer.off("open", onOpen);
      peer.off("error", onInitialError);
      resolve(peer);
    };
    const onInitialError = (error) => {
      peer.off("open", onOpen);
      peer.off("error", onInitialError);
      peer.destroy();
      reject(error);
    };

    peer.on("open", onOpen);
    peer.on("error", onInitialError);
  });
}

export async function createServer({ id, peerOptions } = {}) {
  if (typeof id !== "string" || !id.trim()) {
    throw new TypeError("createServer requires a non-empty id.");
  }
  const peer = await createPeer(id.trim(), peerOptions);
  return new Server(peer);
}

export async function connectToServer(serverId, { peerOptions, connectionOptions } = {}) {
  if (typeof serverId !== "string" || !serverId.trim()) {
    throw new TypeError("connectToServer requires a non-empty server ID.");
  }
  const peer = await createPeer(undefined, peerOptions);
  const connection = peer.connect(serverId.trim(), {
    reliable: true,
    ...connectionOptions
  });
  const client = new Client(peer, connection, serverId.trim());

  if (client.isOpen) {
    return client;
  }

  return new Promise((resolve, reject) => {
    const removeOpen = client.on("open", () => {
      removeOpen();
      removeError();
      resolve(client);
    });
    const removeError = client.on("error", (error) => {
      removeOpen();
      removeError();
      peer.destroy();
      reject(error);
    });
  });
}
