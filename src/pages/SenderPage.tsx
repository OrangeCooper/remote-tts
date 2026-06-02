import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Home, Send, WifiOff } from "lucide-react";
import { GlassButton } from "../components/GlassButton";
import { StatusPill } from "../components/StatusPill";
import { clampMessage, formatTime, normalizeRoomCode } from "../lib/format";
import { createRemoteSocket, getSocketConfigurationError, getSocketUrl } from "../lib/socket";
import type { DeliveryReceipt, PresenceState, RoomAck, SendAck, SentMessage } from "../types";

interface SenderPageProps {
  initialCode?: string;
  onHome: () => void;
}

const MAX_MESSAGE = 1000;

export function SenderPage({ initialCode = "", onHome }: SenderPageProps) {
  const socketRef = useRef<ReturnType<typeof createRemoteSocket> | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);
  const [roomCode, setRoomCode] = useState(normalizeRoomCode(initialCode));
  const [senderName, setSenderName] = useState("");
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState("");
  const [sentMessages, setSentMessages] = useState<SentMessage[]>([]);
  const [presence, setPresence] = useState<PresenceState>({ listenerOnline: false, senderCount: 0 });
  const [connectionStatus, setConnectionStatus] = useState("Connecting");
  const [error, setError] = useState("");

  const canJoin = roomCode.length === 6 && !joining;
  const canSend = joined && message.trim().length > 0 && message.length <= MAX_MESSAGE;
  const remaining = MAX_MESSAGE - message.length;

  useEffect(() => {
    if (!getSocketUrl()) {
      setConnectionStatus("Backend missing");
      setError(getSocketConfigurationError());
      return;
    }

    const socket = createRemoteSocket();
    socketRef.current = socket;
    socket.on("connect", () => setConnectionStatus("Connected"));
    socket.on("disconnect", () => setConnectionStatus("Disconnected"));
    socket.on("connect_error", () => setConnectionStatus("Reconnecting"));
    socket.on("listener-presence", (next: PresenceState) => setPresence(next));
    socket.on("message-delivery", (receipt: DeliveryReceipt) => {
      setSentMessages((current) =>
        current.map((item) =>
          item.clientMessageId === receipt.clientMessageId
            ? {
                ...item,
                status: receipt.delivered ? "delivered" : "offline",
                statusText: receipt.reason
              }
            : item
        )
      );
    });

    return () => {
      socket.disconnect();
      if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const joinRoom = () => {
    if (!canJoin || !socketRef.current) return;
    setJoining(true);
    setError("");
    socketRef.current.timeout(8000).emit("join-room", { roomCode, senderName }, (timeoutError: Error | null, ack?: RoomAck) => {
      setJoining(false);
      if (timeoutError || !ack) {
        setConnectionStatus("Backend timeout");
        setError("The Socket.IO backend did not answer. Check VITE_SOCKET_URL and make sure the Node server is running.");
        return;
      }

      if (!ack.ok) {
        setError(ack.error || "Unable to join this room.");
        return;
      }
      setJoined(true);
      setPresence({ listenerOnline: Boolean(ack.listenerOnline), senderCount: ack.senderCount || 0 });
      const url = new URL(window.location.href);
      url.searchParams.set("room", roomCode);
      window.history.replaceState(null, "", url);
    });
  };

  useEffect(() => {
    if (roomCode.length === 6 && initialCode && !joined && !joining && connectionStatus === "Connected") {
      joinRoom();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connectionStatus, roomCode]);

  const updateTyping = (value: string) => {
    setMessage(clampMessage(value, MAX_MESSAGE));
    if (!joined || !socketRef.current) return;
    socketRef.current.emit("sender-typing", { roomCode, isTyping: value.trim().length > 0 });
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      socketRef.current?.emit("sender-typing", { roomCode, isTyping: false });
    }, 900);
  };

  const sendMessage = () => {
    const text = message.trim();
    if (!canSend || !socketRef.current || !text) return;

    const clientMessageId = crypto.randomUUID();
    const localMessage: SentMessage = {
      clientMessageId,
      text,
      createdAt: Date.now(),
      status: "sending",
      statusText: "Sending"
    };
    setSentMessages((current) => [localMessage, ...current].slice(0, 12));
    setMessage("");
    socketRef.current.emit("sender-typing", { roomCode, isTyping: false });
    socketRef.current.timeout(8000).emit("send-message", { roomCode, text, clientMessageId }, (timeoutError: Error | null, ack?: SendAck) => {
      setSentMessages((current) =>
        current.map((item) =>
          item.clientMessageId === clientMessageId
            ? {
                ...item,
                status: ack?.ok ? "sent" : "failed",
                statusText: ack?.ok ? (ack.listenerOnline ? "Sent" : "Listener offline") : timeoutError ? "Backend timeout" : ack?.error || "Failed"
              }
            : item
        )
      );
      if (timeoutError || !ack?.ok) setError(timeoutError ? "The Socket.IO backend did not answer." : ack?.error || "Message failed.");
    });
  };

  const statusTone = useMemo(() => {
    if (connectionStatus !== "Connected") return "offline" as const;
    return presence.listenerOnline ? "online" : "offline";
  }, [connectionStatus, presence.listenerOnline]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-5xl items-center px-4 py-5 sm:px-6">
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-panel mx-auto grid w-full max-w-3xl gap-5 rounded-[28px] p-5 sm:p-8"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <GlassButton variant="ghost" onClick={onHome} title="Home" aria-label="Home" className="h-11 w-11 px-0">
            <Home className="h-5 w-5" aria-hidden />
          </GlassButton>
          <div className="flex flex-wrap gap-2">
            <StatusPill tone={connectionStatus === "Connected" ? "online" : "offline"}>{connectionStatus}</StatusPill>
            <StatusPill tone={statusTone}>{presence.listenerOnline ? "Listener online" : "Listener offline"}</StatusPill>
          </div>
        </header>

        {!joined ? (
          <section className="grid gap-4">
            <div>
              <h1 className="text-4xl font-semibold tracking-normal text-white sm:text-5xl">Send to speaker</h1>
              <p className="mt-3 text-base leading-7 text-white/58">Enter the listener room code to begin.</p>
            </div>
            <label className="grid gap-2 text-sm text-white/72">
              Room code
              <input
                value={roomCode}
                onChange={(event) => setRoomCode(normalizeRoomCode(event.target.value))}
                onKeyDown={(event) => {
                  if (event.key === "Enter") joinRoom();
                }}
                className="h-16 rounded-[24px] border border-white/10 bg-white/[0.08] px-5 text-center text-3xl font-semibold tracking-[0.2em] text-white outline-none transition focus:border-cyan-200/45 focus:bg-white/[0.12]"
                placeholder="ABC123"
                inputMode="text"
                autoCapitalize="characters"
              />
            </label>
            <label className="grid gap-2 text-sm text-white/72">
              Name
              <input
                value={senderName}
                onChange={(event) => setSenderName(event.target.value.slice(0, 32))}
                className="h-14 rounded-[22px] border border-white/10 bg-white/[0.08] px-5 text-white outline-none transition placeholder:text-white/32 focus:border-cyan-200/45 focus:bg-white/[0.12]"
                placeholder="Guest"
              />
            </label>
            {error ? <div className="rounded-[20px] bg-rose-400/12 p-4 text-sm text-rose-100">{error}</div> : null}
            <GlassButton variant="primary" disabled={!canJoin} onClick={joinRoom} className="min-h-14 text-base">
              {joining ? "Joining" : "Join room"}
              <ArrowRight className="h-5 w-5" aria-hidden />
            </GlassButton>
          </section>
        ) : (
          <section className="grid gap-5">
            <div>
              <div className="room-code-badge mb-4 inline-flex rounded-[22px] px-4 py-3 text-xl font-semibold tracking-[0.16em] text-white">
                {roomCode}
              </div>
              <h1 className="text-4xl font-semibold tracking-normal text-white sm:text-5xl">Message listener</h1>
            </div>

            <div className="grid gap-3">
              <textarea
                value={message}
                onChange={(event) => updateTyping(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    sendMessage();
                  }
                }}
                className="min-h-48 resize-y rounded-[28px] border border-white/10 bg-black/24 p-5 text-lg leading-8 text-white outline-none transition placeholder:text-white/34 focus:border-cyan-200/45 focus:bg-black/18"
                placeholder="Type text to speak aloud..."
                maxLength={MAX_MESSAGE}
              />
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-white/52">
                <span>{remaining} characters left</span>
                <span>Enter sends, Shift+Enter adds a line</span>
              </div>
              {error ? <div className="rounded-[20px] bg-rose-400/12 p-4 text-sm text-rose-100">{error}</div> : null}
              <GlassButton variant="primary" disabled={!canSend} onClick={sendMessage} className="min-h-14 text-base">
                <Send className="h-5 w-5" aria-hidden />
                Send
              </GlassButton>
            </div>

            <div className="grid gap-3">
              <AnimatePresence initial={false}>
                {sentMessages.map((item) => (
                  <motion.article
                    key={item.clientMessageId}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="rounded-[22px] bg-white/[0.08] p-4 ring-1 ring-white/10"
                  >
                    <div className="mb-2 flex items-center justify-between gap-3 text-xs text-white/50">
                      <span className="inline-flex items-center gap-2">
                        {item.status === "delivered" ? (
                          <Check className="h-4 w-4 text-emerald-200" aria-hidden />
                        ) : item.status === "offline" || item.status === "failed" ? (
                          <WifiOff className="h-4 w-4 text-rose-200" aria-hidden />
                        ) : (
                          <span className="h-2 w-2 rounded-full bg-cyan-200 animate-pulse" />
                        )}
                        {item.statusText}
                      </span>
                      <span>{formatTime(item.createdAt)}</span>
                    </div>
                    <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm leading-6 text-white/82">{item.text}</p>
                  </motion.article>
                ))}
              </AnimatePresence>
            </div>
          </section>
        )}
      </motion.section>
    </main>
  );
}
