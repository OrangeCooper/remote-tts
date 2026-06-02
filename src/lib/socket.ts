import { io, Socket } from "socket.io-client";

const LOCAL_BACKEND_URL = "http://localhost:3001";

function isLocalHost() {
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

function isVercelHost() {
  return window.location.hostname.endsWith(".vercel.app");
}

export function getSocketUrl(): string | null {
  const configured = import.meta.env.VITE_SOCKET_URL as string | undefined;
  if (configured) return configured;
  if (window.location.port === "5173") return LOCAL_BACKEND_URL;
  if (isVercelHost()) return null;
  if (isLocalHost()) return window.location.origin;
  return window.location.origin;
}

export function getSocketConfigurationError(): string {
  return [
    "Socket backend is not configured for this deployment.",
    "Vercel can host this React frontend, but it cannot run the persistent Socket.IO server.",
    "Deploy the Node backend on Replit, Render, Railway, Fly.io, or another persistent Node host, then set VITE_SOCKET_URL in Vercel to that backend URL and redeploy."
  ].join(" ");
}

export function createRemoteSocket(): Socket {
  const socketUrl = getSocketUrl();
  if (!socketUrl) {
    throw new Error(getSocketConfigurationError());
  }

  return io(socketUrl, {
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 400,
    reconnectionDelayMax: 3000
  });
}
