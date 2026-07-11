'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { AnimatePresence, motion } from 'motion/react';
import { api } from '@/lib/api';
import { Composer } from '../composer';
import { CloseIcon } from '../icons';
import { useMotionEnabled } from '../motion';
import styles from './compose-modal.module.css';

export function ComposeModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('compose');
  const animate = useMotionEnabled();
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: api.listAccounts, enabled: open });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={styles.overlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          initial={animate ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <motion.div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-label={t('title')}
            initial={animate ? { opacity: 0, y: 12, scale: 0.98 } : false}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={animate ? { opacity: 0, y: 8, scale: 0.985 } : { opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
          >
            <button type="button" className={styles.close} onClick={onClose} aria-label={t('close')}>
              <CloseIcon width={18} height={18} />
            </button>
            <Composer accounts={accounts.data ?? []} onPosted={onClose} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
