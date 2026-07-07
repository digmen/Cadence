'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import styles from './auth-form.module.css';

const PROVIDERS = [
  { id: 'google', label: 'Google' },
  { id: 'github', label: 'GitHub' },
  { id: 'facebook', label: 'Facebook' },
] as const;

export function OAuthButtons() {
  const t = useTranslations('auth');
  const { data } = useQuery({ queryKey: ['providers'], queryFn: api.providers });

  return (
    <div className={styles.oauth}>
      {PROVIDERS.map((p) => {
        const enabled = data?.[p.id] ?? false;
        return (
          <a
            key={p.id}
            href={enabled ? api.oauthUrl(p.id) : undefined}
            aria-disabled={!enabled}
            title={enabled ? undefined : t('providerDisabled')}
            className={enabled ? 'btn btn--block' : `btn btn--block ${styles.disabled}`}
            onClick={(e) => {
              if (!enabled) e.preventDefault();
            }}
          >
            {t('continueWith', { provider: p.label })}
          </a>
        );
      })}
    </div>
  );
}
