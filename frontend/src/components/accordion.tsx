'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useMotionEnabled } from './motion';
import styles from './accordion.module.css';

export interface AccordionItem {
  q: string;
  a: string;
}

/**
 * Smoothly animated FAQ accordion (height + chevron). One item open at a time.
 * Falls back to instant open/close on phones / reduced motion.
 */
export function Accordion({ items }: { items: AccordionItem[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const animate = useMotionEnabled();

  return (
    <div className={styles.list}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={i} className={styles.item}>
            <button
              type="button"
              className={styles.q}
              aria-expanded={isOpen}
              onClick={() => setOpen(isOpen ? null : i)}
            >
              <span>{item.q}</span>
              <motion.span
                className={styles.chevron}
                aria-hidden="true"
                animate={{ rotate: isOpen ? 45 : 0 }}
                transition={{ duration: animate ? 0.2 : 0 }}
              >
                +
              </motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  className={styles.aWrap}
                  initial={animate ? { height: 0, opacity: 0 } : false}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={animate ? { height: 0, opacity: 0 } : undefined}
                  transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                >
                  <p className={styles.a}>{item.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
