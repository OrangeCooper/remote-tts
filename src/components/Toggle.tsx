import { motion } from "framer-motion";

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-[20px] bg-white/[0.07] px-4 py-3 text-left text-sm text-white/86 transition hover:bg-white/[0.11]"
    >
      <span>{label}</span>
      <span
        className={`relative h-7 w-12 rounded-full p-1 transition ${
          checked ? "bg-cyan-300/70 shadow-[0_0_24px_rgba(103,232,249,0.34)]" : "bg-white/14"
        }`}
      >
        <motion.span
          layout
          className="block h-5 w-5 rounded-full bg-white shadow-lg"
          animate={{ x: checked ? 20 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 34 }}
        />
      </span>
    </button>
  );
}
