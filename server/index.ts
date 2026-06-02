import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { createServer } from "node:http";
import { Server, Socket } from "socket.io";

type ClientRole = "listener" | "sender";

interface RemoteMessage {
  id: string;
  roomCode: string;
  text: string;
  senderId: string;
  senderName: string;
  createdAt: number;
}

interface RoomState {
  code: string;
  createdAt: number;
  updatedAt: number;
  listenerId: string | null;
  senderIds: Set<string>;
  typingSenderIds: Set<string>;
  messages: RemoteMessage[];
}

interface RateBucket {
  tokens: number;
  updatedAt: number;
}

const PORT = Number(process.env.PORT || 3001);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "*";
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const ROOM_CODE_LENGTH = 6;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY = 100;
const ROOM_IDLE_TTL_MS = 30 * 60 * 1000;
const MESSAGE_TOKENS = 8;
const MESSAGE_REFILL_MS = 10_000;

const app = express();
const httpServer = createServer(app);
const rooms = new Map<string, RoomState>();
const messageBuckets = new Map<string, RateBucket>();

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(
  cors({
    origin: CLIENT_ORIGIN === "*" ? true : CLIENT_ORIGIN.split(",").map((origin) => origin.trim()),
    credentials: true
  })
);
app.use(express.json({ limit: "16kb" }));

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    rooms: rooms.size,
    uptime: process.uptime()
  });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(__dirname, "../dist");
app.use(express.static(publicDir));
app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"), (error) => {
    if (error) {
      res.status(404).send("Remote TTS frontend has not been built yet.");
    }
  });
});

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_ORIGIN === "*" ? true : CLIENT_ORIGIN.split(",").map((origin) => origin.trim()),
    credentials: true
  },
  connectionStateRecovery: {
    maxDisconnectionDuration: 60_000
  }
});

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    let code = "";
    for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
      code += ROOM_ALPHABET[crypto.randomInt(ROOM_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }

  throw new Error("Unable to generate a unique room code.");
}

function normalizeRoomCode(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const code = input.trim().toUpperCase();
  return /^[A-Z0-9]{6}$/.test(code) ? code : null;
}

function sanitizeText(input: unknown, maxLength = MAX_MESSAGE_LENGTH): string {
  if (typeof input !== "string") return "";
  return input
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\s+$/g, "")
    .slice(0, maxLength);
}

function sanitizeSenderName(input: unknown): string {
  const name = sanitizeText(input, 32).trim();
  return name || "Guest";
}

function getRoomSummary(room: RoomState) {
  return {
    roomCode: room.code,
    listenerOnline: Boolean(room.listenerId),
    senderCount: room.senderIds.size,
    history: room.messages
  };
}

function emitPresence(room: RoomState) {
  io.to(room.code).emit("listener-presence", {
    listenerOnline: Boolean(room.listenerId),
    senderCount: room.senderIds.size
  });
}

function emitTyping(room: RoomState) {
  io.to(room.code).emit("typing-state", {
    isTyping: room.typingSenderIds.size > 0,
    typingCount: room.typingSenderIds.size
  });
}

function leaveCurrentRoom(socket: Socket) {
  const roomCode = socket.data.roomCode as string | undefined;
  const role = socket.data.role as ClientRole | undefined;
  if (!roomCode) return;

  const room = rooms.get(roomCode);
  if (!room) return;

  if (role === "listener" && room.listenerId === socket.id) {
    room.listenerId = null;
  }

  if (role === "sender") {
    room.senderIds.delete(socket.id);
    room.typingSenderIds.delete(socket.id);
  }

  socket.leave(roomCode);
  socket.data.roomCode = undefined;
  socket.data.role = undefined;
  room.updatedAt = Date.now();
  emitPresence(room);
  emitTyping(room);
}

function consumeMessageToken(socketId: string): boolean {
  const now = Date.now();
  const bucket = messageBuckets.get(socketId) || { tokens: MESSAGE_TOKENS, updatedAt: now };
  const elapsedWindows = Math.floor((now - bucket.updatedAt) / MESSAGE_REFILL_MS);

  if (elapsedWindows > 0) {
    bucket.tokens = Math.min(MESSAGE_TOKENS, bucket.tokens + elapsedWindows * MESSAGE_TOKENS);
    bucket.updatedAt += elapsedWindows * MESSAGE_REFILL_MS;
  }

  if (bucket.tokens <= 0) {
    messageBuckets.set(socketId, bucket);
    return false;
  }

  bucket.tokens -= 1;
  messageBuckets.set(socketId, bucket);
  return true;
}

function touchRoom(room: RoomState) {
  room.updatedAt = Date.now();
}

io.on("connection", (socket) => {
  socket.on("create-room", (_payload, callback) => {
    try {
      leaveCurrentRoom(socket);
      const code = generateRoomCode();
      const room: RoomState = {
        code,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        listenerId: socket.id,
        senderIds: new Set(),
        typingSenderIds: new Set(),
        messages: []
      };
      rooms.set(code, room);
      socket.join(code);
      socket.data.roomCode = code;
      socket.data.role = "listener";
      callback?.({ ok: true, ...getRoomSummary(room) });
      emitPresence(room);
    } catch {
      callback?.({ ok: false, error: "Unable to create a room right now." });
    }
  });

  socket.on("resume-listener", (payload, callback) => {
    const code = normalizeRoomCode(payload?.roomCode);
    if (!code) {
      callback?.({ ok: false, error: "Invalid room code." });
      return;
    }

    leaveCurrentRoom(socket);
    let room = rooms.get(code);
    if (!room) {
      room = {
        code,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        listenerId: socket.id,
        senderIds: new Set(),
        typingSenderIds: new Set(),
        messages: []
      };
      rooms.set(code, room);
    } else if (room.listenerId && room.listenerId !== socket.id) {
      callback?.({ ok: false, error: "That room already has a listener." });
      return;
    } else {
      room.listenerId = socket.id;
      touchRoom(room);
    }

    socket.join(code);
    socket.data.roomCode = code;
    socket.data.role = "listener";
    callback?.({ ok: true, ...getRoomSummary(room) });
    emitPresence(room);
  });

  socket.on("join-room", (payload, callback) => {
    const code = normalizeRoomCode(payload?.roomCode);
    if (!code) {
      callback?.({ ok: false, error: "Enter a valid 6-character room code." });
      return;
    }

    const room = rooms.get(code);
    if (!room) {
      callback?.({ ok: false, error: "Room not found. Ask the listener for a fresh code." });
      return;
    }

    leaveCurrentRoom(socket);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.role = "sender";
    socket.data.senderName = sanitizeSenderName(payload?.senderName);
    room.senderIds.add(socket.id);
    touchRoom(room);
    callback?.({ ok: true, ...getRoomSummary(room) });
    emitPresence(room);
  });

  socket.on("sender-typing", (payload) => {
    const code = normalizeRoomCode(payload?.roomCode);
    const room = code ? rooms.get(code) : null;
    if (!room || socket.data.role !== "sender" || socket.data.roomCode !== code) return;

    if (payload?.isTyping) {
      room.typingSenderIds.add(socket.id);
    } else {
      room.typingSenderIds.delete(socket.id);
    }
    touchRoom(room);
    emitTyping(room);
  });

  socket.on("send-message", (payload, callback) => {
    const code = normalizeRoomCode(payload?.roomCode);
    const room = code ? rooms.get(code) : null;
    const text = sanitizeText(payload?.text).trim();
    const clientMessageId = sanitizeText(payload?.clientMessageId, 80);

    if (!room || socket.data.role !== "sender" || socket.data.roomCode !== code) {
      callback?.({ ok: false, error: "Join a room before sending." });
      return;
    }

    if (!consumeMessageToken(socket.id)) {
      callback?.({ ok: false, error: "Slow down for a moment before sending more text." });
      return;
    }

    if (!text) {
      callback?.({ ok: false, error: "Type a message first." });
      return;
    }

    const message: RemoteMessage = {
      id: crypto.randomUUID(),
      roomCode: room.code,
      text,
      senderId: socket.id,
      senderName: sanitizeSenderName(socket.data.senderName),
      createdAt: Date.now()
    };

    room.messages.push(message);
    room.messages = room.messages.slice(-MAX_HISTORY);
    room.typingSenderIds.delete(socket.id);
    touchRoom(room);
    callback?.({ ok: true, messageId: message.id, clientMessageId, listenerOnline: Boolean(room.listenerId) });
    emitTyping(room);
    io.to(room.code).emit("message-history", room.messages);

    if (!room.listenerId) {
      io.to(socket.id).emit("message-delivery", {
        messageId: message.id,
        clientMessageId,
        delivered: false,
        reason: "Listener offline"
      });
      return;
    }

    io.to(room.listenerId)
      .timeout(1000)
      .emit("room-message", message, (error: Error | null) => {
        io.to(socket.id).emit("message-delivery", {
          messageId: message.id,
          clientMessageId,
          delivered: !error,
          reason: error ? "Waiting for listener acknowledgement" : "Delivered"
        });
      });
  });

  socket.on("disconnect", () => {
    leaveCurrentRoom(socket);
    messageBuckets.delete(socket.id);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const empty = !room.listenerId && room.senderIds.size === 0;
    if (empty && now - room.updatedAt > ROOM_IDLE_TTL_MS) {
      rooms.delete(code);
    }
  }
}, 60_000).unref();

httpServer.listen(PORT, () => {
  console.log(`Remote TTS server listening on http://localhost:${PORT}`);
});
