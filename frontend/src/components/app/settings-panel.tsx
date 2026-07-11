'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { LocaleSwitcher } from '../locale-switcher';
import { ThemeToggle } from '../theme-toggle';
import styles from './section.module.css';

export function SettingsPanel() {
  const t = useTranslations('app.settings');
  const me = useQuery({ queryKey: ['me'], queryFn: api.me });
  const user = me.data?.user;

  return (
    <div className={styles.wrap}>
      <div className={styles.hero}>
        <div>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>
      </div>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{t('profile')}</h2>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t('name')}</span>
          <span className={styles.fieldValue}>{user?.name ?? '—'}</span>
        </div>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t('email')}</span>
          <span className={styles.fieldValue}>{user?.email ?? '—'}</span>
        </div>
      </section>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{t('preferences')}</h2>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t('language')}</span>
          <LocaleSwitcher />
        </div>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>{t('theme')}</span>
          <ThemeToggle />
        </div>
      </section>
    </div>
  );
}
