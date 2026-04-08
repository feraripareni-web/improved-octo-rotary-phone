"use client";

import { motion } from "framer-motion";

export function LiveDot() {
  return (
    <span className="relative inline-flex h-2 w-2">
      <motion.span
        className="absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"
        animate={{ scale: [1, 1.6, 1], opacity: [0.75, 0, 0.75] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
    </span>
  );
}
