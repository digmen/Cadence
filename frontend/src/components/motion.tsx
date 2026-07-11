'use client';

/**
 * Thin motion helpers built on `motion/react`. Animations are deliberately restrained and
 * self-disabling: they never run when the user prefers reduced motion, and scroll-reveal is
 * gated to tablet-and-up pointer devices so phones stay perfectly still (a repeated user ask).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';

/** SSR-safe media-query hook. Returns false on the server and first client render. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    setMatches(mql.matches);
    const onChange = () => setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** True when tasteful motion is appropriate: not reduced-motion, and screen is tablet+. */
export function useMotionEnabled(): boolean {
  const reduce = useReducedMotion();
  const wide = useMediaQuery('(min-width: 48rem)');
  return !reduce && wide;
}

const revealVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0 },
};

const staggerContainer: Variants = { hidden: {}, shown: { transition: { staggerChildren: 0.06 } } };
const staggerItem: Variants = { hidden: { opacity: 0, y: 12 }, shown: { opacity: 1, y: 0 } };
const EASE = [0.4, 0, 0.2, 1] as const;

/** Fade + rise a block in on mount (above-the-fold hero, auth card, …). No-op on phones/reduced. */
export function FadeIn({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const enabled = useMotionEnabled();
  if (!enabled) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Staggered list container (<ul>) + item (<li>) — cards flow in one after another. */
export function StaggerUl({ children, className }: { children: ReactNode; className?: string }) {
  const enabled = useMotionEnabled();
  if (!enabled) return <ul className={className}>{children}</ul>;
  return (
    <motion.ul className={className} variants={staggerContainer} initial="hidden" animate="shown">
      {children}
    </motion.ul>
  );
}
export function StaggerLi({ children, className }: { children: ReactNode; className?: string }) {
  const enabled = useMotionEnabled();
  if (!enabled) return <li className={className}>{children}</li>;
  return (
    <motion.li className={className} variants={staggerItem} transition={{ duration: 0.4, ease: EASE }}>
      {children}
    </motion.li>
  );
}

/**
 * Fade-and-rise a block into view once, when it scrolls near the viewport. Falls back to a plain
 * wrapper (no animation) on phones / reduced-motion, so nothing ever gets stuck hidden.
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const enabled = useMotionEnabled();
  if (!enabled) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      variants={revealVariants}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1], delay }}
    >
      {children}
    </motion.div>
  );
}
