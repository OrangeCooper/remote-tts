import { io, Socket } from "socket.io-client";

export function getSocketUrl() {
  const configured = import.meta.env.VITE_SOCKET_URL as string | undefined;
  if (configured) return configured;
  if (window.location.port === "5173") return "http://localhost:3001";
  return window.location.origin;
}

export function createRemoteSocket(): Socket {
  return io(getSocketUrl(), {
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 400,
    reconnectionDelayMax: 3000
  });
}
