import { motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import { formatTime } from "../lib/format";
import type { RemoteMessage } from "../types";

interface MessageBubbleProps {
  message: RemoteMessage;
  isSpeaking?: boolean;
}

export function MessageBubble({ message, isSpeaking = false }: MessageBubbleProps) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 340, damping: 28 }}
      className={`relative overflow-hidden rounded-[24px] px-5 py-4 text-white shadow-lg ring-1 ${
        isSpeaking
          ? "bg-cyan-200/[0.14] ring-cyan-200/35 shadow-[0_0_36px_rgba(103,232,249,0.22)]"
          : "bg-white/[0.09] ring-white/10"
      }`}
    >
      <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      <div className="mb-2 flex items-center justify-between gap-3 text-xs text-white/54">
        <span>{message.senderName}</span>
        <span className="inline-flex items-center gap-2">
          {isSpeaking ? <Volume2 className="h-3.5 w-3.5 text-cyan-100" aria-hidden /> : null}
          {formatTime(message.createdAt)}
        </span>
      </div>
      <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-white/92">{message.text}</p>
    </motion.article>
  );
}
