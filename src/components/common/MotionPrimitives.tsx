"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowUp } from "lucide-react";
import { toBn } from "@/lib/format";

export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

interface MotionRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function MotionReveal({
  children,
  className,
  delay = 0,
  y = 20,
}: MotionRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.65, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}

export function StaggerGroup({
  children,
  className,
  stagger = 0.06,
}: StaggerGroupProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.55, ease: EDITORIAL_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      style={{ scaleX: scrollYProgress, transformOrigin: "0% 50%" }}
      className="pointer-events-none h-[2px] w-full bg-honey"
      aria-hidden="true"
    />
  );
}

interface ParallaxImageFrameProps {
  children: React.ReactNode;
  className?: string;
}

export function ParallaxImageFrame({
  children,
  className,
}: ParallaxImageFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-4%", "4%"]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0.35, clipPath: "inset(10% 0% 0% 0%)" }}
      whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.85, ease: EDITORIAL_EASE }}
      className={`relative overflow-hidden ${className || ""}`}
    >
      <motion.div
        style={{ y, scale: 1.09 }}
        className="absolute inset-0 will-change-transform"
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function EditorialPageFade({
  children,
  className,
  pageKey,
}: {
  children: React.ReactNode;
  className?: string;
  pageKey?: string;
}) {
  return (
    <motion.main
      key={pageKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.main>
  );
}

interface CountUpNumberProps {
  to: number;
  suffix?: string;
  duration?: number;
}

export function CountUpNumber({
  to,
  suffix = "",
  duration = 1.2,
}: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const hasAnimatedRef = useRef(false);
  const isInView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState<number>(to);

  useEffect(() => {
    if (!isInView || hasAnimatedRef.current) return;
    hasAnimatedRef.current = true;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;
    const controls = animate(Math.max(0, Math.floor(to * 0.65)), to, {
      duration: Math.min(duration, 0.8),
      ease: EDITORIAL_EASE,
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [isInView, to, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {toBn(display)}
      {suffix}
    </span>
  );
}

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.92 }}
          transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="উপরে ফিরে যান"
          className="fixed bottom-20 right-4 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-forest/20 bg-forest text-cream shadow-sm transition-colors hover:bg-terracotta hover:text-[#FFFDF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-honey md:bottom-8 md:right-6"
        >
          <ArrowUp className="h-5 w-5" strokeWidth={1.8} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
