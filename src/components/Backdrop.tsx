export function Backdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(114,173,255,0.24),transparent_30%),radial-gradient(circle_at_78%_8%,rgba(189,132,255,0.18),transparent_28%),radial-gradient(circle_at_55%_86%,rgba(78,224,205,0.14),transparent_34%),linear-gradient(145deg,#050507_0%,#0b0c12_42%,#10131b_100%)]" />
      <div className="absolute left-[-18%] top-[-24%] h-[42rem] w-[42rem] rounded-full bg-cyan-300/15 blur-3xl animate-aurora" />
      <div className="absolute right-[-16%] top-[8%] h-[38rem] w-[38rem] rounded-full bg-violet-400/16 blur-3xl animate-aurora [animation-delay:-7s]" />
      <div className="absolute bottom-[-20%] left-[20%] h-[34rem] w-[34rem] rounded-full bg-blue-400/12 blur-3xl animate-aurora [animation-delay:-12s]" />
      <div className="absolute inset-0 opacity-[0.08] [background-image:radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:28px_28px]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.08),transparent_18%,transparent_80%,rgba(0,0,0,0.35))]" />
    </div>
  );
}
