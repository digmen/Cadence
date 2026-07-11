'use client';

import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useMotionEnabled } from '../motion';
import { PLATFORM_GLYPHS, CheckIcon } from '../icons';
import styles from './fanout-demo.module.css';

const NETWORKS = ['instagram', 'x', 'linkedin', 'tiktok', 'youtube', 'facebook', 'threads', 'bluesky'] as const;

/**
 * The "wow" visual: one post card in the middle, eight network tiles fanning out from it.
 * On scroll-into-view the tiles pop out one by one along their connectors; static on phones.
 */
export function FanoutDemo() {
  const t = useTranslations('landing.fanout');
  const animate = useMotionEnabled();

  return (
    <div className={styles.stage}>
      {/* Source: the composed post */}
      <motion.div
        className={styles.post}
        initial={animate ? { opacity: 0, scale: 0.9 } : false}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
      >
        <span className={styles.postLabel}>{t('postLabel')}</span>
        <span className={styles.postLine} />
        <span className={styles.postLineSm} />
        <span className={styles.postBtn}>
          <CheckIcon width={12} height={12} /> Publish
        </span>
      </motion.div>

      {/* Fan-out: network tiles */}
      <div className={styles.grid}>
        {NETWORKS.map((id, i) => {
          const Glyph = PLATFORM_GLYPHS[id];
          return (
            <motion.span
              key={id}
              className={styles.tile}
              initial={animate ? { opacity: 0, scale: 0.5, y: -18 } : false}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.35, delay: animate ? 0.25 + i * 0.08 : 0, ease: [0.34, 1.3, 0.64, 1] }}
            >
              <Glyph width={22} height={22} />
              <motion.span
                className={styles.tick}
                initial={animate ? { opacity: 0, scale: 0 } : false}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ delay: animate ? 0.55 + i * 0.08 : 0, duration: 0.25 }}
              >
                <CheckIcon width={10} height={10} />
              </motion.span>
            </motion.span>
          );
        })}
      </div>
    </div>
  );
}
