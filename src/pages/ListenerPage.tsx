import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Copy, Headphones, Home, Link, QrCode, Square } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { GlassButton } from "../components/GlassButton";
import { MessageBubble } from "../components/MessageBubble";
import { Slider } from "../components/Slider";
import { StatusPill } from "../components/StatusPill";
import { Toggle } from "../components/Toggle";
import { createRemoteSocket, getSocketConfigurationError, getSocketUrl } from "../lib/socket";
import { useSpeechQueue } from "../hooks/useSpeechQueue";
import type { PresenceState, RemoteMessage, RoomAck } from "../types";

interface ListenerPageProps {
  onHome: () => void;
}

export function ListenerPage({ onHome }: ListenerPageProps) {
  const socketRef = useRef<ReturnType<typeof createRemoteSocket> | null>(null);
  const [roomCode, setRoomCode] = useState("");
  const [messages, setMessages] = useState<RemoteMessage[]>([]);
  const [presence, setPresence] = useState<PresenceState>({ listenerOnline: false, senderCount: 0 });
  const [typingCount, setTypingCount] = useState(0);
  const [connectionStatus, setConnectionStatus] = useState("Connecting");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const { voices, settings, speakingMessageId, enqueueSpeech, stopSpeech, updateSettings } = useSpeechQueue();

  const joinUrl = useMemo(() => {
    if (!roomCode) return "";
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", roomCode);
    return url.toString();
  }, [roomCode]);

  const mergeHistory = useCallback((history: RemoteMessage[]) => {
    setMessages(history);
  }, []);

  const addMessage = useCallback(
    (message: RemoteMessage) => {
      setMessages((current) => {
        if (current.some((item) => item.id === message.id)) return current;
        return [...current, message].slice(-100);
      });
      enqueueSpeech(message);
    },
    [enqueueSpeech]
  );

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
    socket.on("typing-state", (payload: { isTyping: boolean; typingCount: number }) => {
      setTypingCount(payload.isTyping ? payload.typingCount : 0);
    });
    socket.on("message-history", mergeHistory);
    socket.on("room-message", (message: RemoteMessage, ack?: (response: { ok: boolean }) => void) => {
      addMessage(message);
      ack?.({ ok: true });
    });

    const storedCode = sessionStorage.getItem("remote-tts-listener-room");
    const eventName = storedCode ? "resume-listener" : "create-room";
    socket.timeout(8000).emit(eventName, { roomCode: storedCode }, (timeoutError: Error | null, ack?: RoomAck) => {
      if (timeoutError || !ack) {
        setConnectionStatus("Backend timeout");
        setError("The Socket.IO backend did not answer. Check VITE_SOCKET_URL and make sure the Node server is running.");
        return;
      }

      if (!ack.ok || !ack.roomCode) {
        setError(ack.error || "Unable to create a listener room.");
        return;
      }
      setRoomCode(ack.roomCode);
      setPresence({ listenerOnline: Boolean(ack.listenerOnline), senderCount: ack.senderCount || 0 });
      setMessages(ack.history || []);
      sessionStorage.setItem("remote-tts-listener-room", ack.roomCode);
    });

    return () => {
      socket.disconnect();
      stopSpeech();
    };
  }, [addMessage, mergeHistory, stopSpeech]);

  const copyRoomCode = async () => {
    await navigator.clipboard.writeText(roomCode);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[390px_minmax(0,1fr)]">
      <aside className="glass-panel rounded-[28px] p-5 sm:p-6 lg:sticky lg:top-5 lg:h-[calc(100dvh-2.5rem)]">
        <div className="flex items-center justify-between gap-3">
          <GlassButton variant="ghost" onClick={onHome} title="Home" aria-label="Home" className="h-11 w-11 px-0">
            <Home className="h-5 w-5" aria-hidden />
          </GlassButton>
          <StatusPill tone={connectionStatus === "Connected" ? "online" : "offline"}>{connectionStatus}</StatusPill>
        </div>

        <section className="mt-6 rounded-[28px] bg-white/[0.08] p-5 text-center shadow-glass ring-1 ring-white/10">
          <div className="mb-3 flex items-center justify-center gap-2 text-sm font-medium text-cyan-100/80">
            <Headphones className="h-4 w-4" aria-hidden />
            Listener room
          </div>
          <div className="room-code-badge mx-auto w-fit rounded-[26px] px-6 py-4 text-4xl font-semibold tracking-[0.18em] text-white sm:text-5xl">
            {roomCode || "------"}
          </div>
          <div className="mt-4 flex justify-center">
            <GlassButton onClick={copyRoomCode} disabled={!roomCode}>
              <Copy className="h-4 w-4" aria-hidden />
              {copied ? "Copied" : "Copy"}
            </GlassButton>
          </div>
          {joinUrl ? (
            <div className="mt-5 grid place-items-center gap-3">
              <div className="rounded-[24px] bg-white p-3 shadow-xl">
                <QRCodeSVG value={joinUrl} size={168} bgColor="#ffffff" fgColor="#050507" />
              </div>
              <div className="flex max-w-full items-center gap-2 truncate text-xs text-white/48">
                <QrCode className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">{joinUrl}</span>
              </div>
            </div>
          ) : null}
        </section>

        {error ? <div className="mt-4 rounded-[20px] bg-rose-400/12 p-4 text-sm text-rose-100">{error}</div> : null}

        <section className="mt-5 grid gap-3">
          <div className="flex flex-wrap gap-2">
            <StatusPill tone="online">{presence.senderCount} sender{presence.senderCount === 1 ? "" : "s"}</StatusPill>
            <StatusPill tone={presence.listenerOnline ? "online" : "offline"}>
              {presence.listenerOnline ? "Listener online" : "Listener offline"}
            </StatusPill>
          </div>

          <label className="grid gap-2 rounded-[20px] bg-white/[0.07] px-4 py-3 text-sm text-white/82">
            <span>Voice</span>
            <select
              className="w-full rounded-2xl border border-white/10 bg-black/30 px-3 py-3 text-white outline-none"
              value={settings.voiceURI}
              onChange={(event) => updateSettings({ voiceURI: event.target.value })}
            >
              {voices.length === 0 ? <option value="">Default voice</option> : null}
              {voices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>
                  {voice.name} {voice.lang ? `(${voice.lang})` : ""}
                </option>
              ))}
            </select>
          </label>

          <Slider label="Rate" min={0.5} max={2} step={0.1} value={settings.rate} onChange={(rate) => updateSettings({ rate })} />
          <Slider label="Pitch" min={0} max={2} step={0.1} value={settings.pitch} onChange={(pitch) => updateSettings({ pitch })} />
          <Slider label="Volume" min={0} max={1} step={0.1} value={settings.volume} onChange={(volume) => updateSettings({ volume })} />
          <Toggle label="Auto-speak" checked={settings.autoSpeak} onChange={(autoSpeak) => updateSettings({ autoSpeak })} />
          <Toggle label="Queue messages" checked={settings.queueMessages} onChange={(queueMessages) => updateSettings({ queueMessages })} />
          <Toggle label="Interrupt for new messages" checked={settings.interruptSpeech} onChange={(interruptSpeech) => updateSettings({ interruptSpeech })} />
          <Toggle label="Notification sound" checked={settings.notificationSound} onChange={(notificationSound) => updateSettings({ notificationSound })} />
          <GlassButton onClick={stopSpeech} variant="ghost">
            <Square className="h-4 w-4" aria-hidden />
            Stop speech
          </GlassButton>
        </section>
      </aside>

      <section className="glass-panel flex min-h-[calc(100dvh-2.5rem)] flex-col rounded-[28px] p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-white">Incoming messages</h2>
            <p className="mt-1 text-sm text-white/52">{messages.length} active-room message{messages.length === 1 ? "" : "s"}</p>
          </div>
          <AnimatePresence>
            {typingCount > 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="rounded-full bg-white/[0.09] px-4 py-2 text-sm text-cyan-100"
              >
                {typingCount} typing<span className="typing-dot">.</span><span className="typing-dot [animation-delay:120ms]">.</span><span className="typing-dot [animation-delay:240ms]">.</span>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          <div className="grid gap-3 pb-2">
            <AnimatePresence initial={false}>
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} isSpeaking={speakingMessageId === message.id} />
              ))}
            </AnimatePresence>
            {messages.length === 0 ? (
              <div className="grid min-h-[360px] place-items-center rounded-[28px] bg-white/[0.04] text-center ring-1 ring-white/10">
                <div>
                  <Link className="mx-auto mb-4 h-8 w-8 text-white/42" aria-hidden />
                  <p className="text-lg font-medium text-white/78">Share the room code</p>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-white/48">Messages will appear here and speak automatically on this device.</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
