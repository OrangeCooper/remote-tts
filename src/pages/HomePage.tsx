import { AnimatePresence, motion } from "framer-motion";
import { Headphones, Keyboard, Sparkles } from "lucide-react";
import { GlassButton } from "../components/GlassButton";

interface HomePageProps {
  onListen: () => void;
  onSend: () => void;
}

export function HomePage({ onListen, onSend }: HomePageProps) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-6xl items-center px-4 py-8 sm:px-6">
      <AnimatePresence mode="wait">
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="grid w-full gap-6 lg:grid-cols-[1.04fr_0.96fr]"
        >
          <div className="glass-panel flex min-h-[520px] flex-col justify-between rounded-[28px] p-6 sm:p-8 lg:p-10">
            <div>
              <div className="mb-8 inline-flex items-center gap-2 rounded-full bg-white/[0.08] px-3 py-2 text-xs font-medium text-white/70 ring-1 ring-white/10">
                <Sparkles className="h-4 w-4 text-cyan-100" aria-hidden />
                Browser-to-speaker relay
              </div>
              <h1 className="max-w-2xl text-balance text-5xl font-semibold leading-[0.95] tracking-normal text-white sm:text-7xl">
                Remote TTS
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-8 text-white/68">
                Create a private room, share the code, and incoming text is spoken aloud on the listener device in real time.
              </p>
            </div>

            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              <GlassButton variant="primary" onClick={onListen} className="min-h-14 text-base">
                <Headphones className="h-5 w-5" aria-hidden />
                Listen
              </GlassButton>
              <GlassButton onClick={onSend} className="min-h-14 text-base">
                <Keyboard className="h-5 w-5" aria-hidden />
                Send
              </GlassButton>
            </div>
          </div>

          <div className="grid gap-6">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
              className="glass-panel rounded-[28px] p-6 sm:p-8"
            >
              <div className="text-sm uppercase tracking-[0.18em] text-cyan-100/70">Listener</div>
              <div className="mt-5 rounded-[26px] bg-white/[0.07] p-5 ring-1 ring-white/10">
                <div className="mb-3 h-2 w-24 rounded-full bg-white/20" />
                <div className="mb-7 h-2 w-36 rounded-full bg-white/10" />
                <div className="grid gap-3">
                  <div className="rounded-[22px] bg-cyan-200/[0.13] p-4 shadow-[0_0_34px_rgba(103,232,249,0.16)]">
                    <div className="h-2 w-20 rounded-full bg-cyan-100/38" />
                    <div className="mt-3 h-2 w-full rounded-full bg-white/22" />
                    <div className="mt-2 h-2 w-3/4 rounded-full bg-white/16" />
                  </div>
                  <div className="rounded-[22px] bg-white/[0.08] p-4">
                    <div className="h-2 w-24 rounded-full bg-white/22" />
                    <div className="mt-3 h-2 w-5/6 rounded-full bg-white/14" />
                  </div>
                </div>
              </div>
            </motion.div>

            <div className="glass-panel rounded-[28px] p-6 sm:p-8">
              <div className="text-sm uppercase tracking-[0.18em] text-violet-100/70">Sender</div>
              <div className="mt-5 grid gap-3">
                <div className="rounded-[22px] bg-white/[0.08] p-4">
                  <div className="h-2 w-16 rounded-full bg-white/22" />
                  <div className="mt-4 h-20 rounded-[18px] bg-black/20 ring-1 ring-white/10" />
                </div>
                <div className="h-12 rounded-[20px] bg-white/[0.12] shadow-glow" />
              </div>
            </div>
          </div>
        </motion.section>
      </AnimatePresence>
    </main>
  );
}
