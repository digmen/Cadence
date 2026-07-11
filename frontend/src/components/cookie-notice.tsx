'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import styles from './cookie-notice.module.css';

const KEY = 'cadence-cookie-notice';

/**
 * Dismissible notice that Cadence uses essential cookies (auth + language). Purely informational —
 * our cookies are strictly necessary — and remembered in localStorage so it shows only once.
 */
export function CookieNotice() {
  const t = useTranslations('cookies');
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      /* storage blocked — just don't show */
    }
  }, []);

  if (!show) return null;

  const accept = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setShow(false);
  };

  return (
    <div className={styles.wrap} role="dialog" aria-label={t('title')}>
      <p className={styles.text}>
        {t('text')}{' '}
        <Link href="/privacy" className={styles.link}>
          {t('learnMore')}
        </Link>
      </p>
      <button type="button" className="btn btn--primary btn--sm" onClick={accept}>
        {t('accept')}
      </button>
    </div>
  );
}
