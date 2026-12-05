import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/** Animate only the incoming screen; never retain an old live conversation. */
export function AnimatedPage({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="min-w-0 flex-1"
      initial={reduced ? false : { opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 28, mass: 0.7 }}
    >
      {children}
    </motion.div>
  );
}

export function NavGlow() {
  return <motion.span aria-hidden="true" layoutId="active-navigation" className="nav-glow" transition={{ type: "spring", stiffness: 420, damping: 32 }} />;
}