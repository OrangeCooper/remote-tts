import type { ReactNode } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { usePointerGlow } from "../hooks/usePointerGlow";

interface GlassButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}

export function GlassButton({ children, className = "", variant = "secondary", ...props }: GlassButtonProps) {
  const onPointerMove = usePointerGlow();
  const variantClass =
    variant === "primary"
      ? "bg-white/18 text-white shadow-glow"
      : variant === "ghost"
        ? "bg-white/[0.06] text-white/82"
        : "bg-white/[0.11] text-white";

  return (
    <motion.button
      whileHover={{ y: -1, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      onPointerMove={onPointerMove}
      className={`glass-button relative inline-flex items-center justify-center gap-2 rounded-[22px] px-5 py-3 text-sm font-semibold tracking-normal outline-none transition disabled:cursor-not-allowed disabled:opacity-45 ${variantClass} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
