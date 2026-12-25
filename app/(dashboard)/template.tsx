"use client";
import { motion } from "framer-motion";

/** Remounts on every navigation, so each page fades up once. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <motion.div initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} transition={{ duration: 0.12 }}>{children}</motion.div>;
}
