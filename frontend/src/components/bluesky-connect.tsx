'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { BlueskyGlyph } from './icons';
import styles from './posts.module.css';

export function BlueskyConnect({ onDone }: { onDone: () => void }) {
  const t = useTranslations('bluesky');
  const qc = useQueryClient();
  const [identifier, setIdentifier] = useState('');
  const [appPassword, setAppPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () => api.connectBluesky({ identifier, appPassword }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['available'] });
      onDone();
    },
    onError: () => setError(t('error')),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    mutation.mutate();
  }

  return (
    <form className={styles.blueskyForm} onSubmit={submit}>
      <div className={styles.blueskyHead}>
        <BlueskyGlyph width={20} height={20} />
        <strong>{t('title')}</strong>
      </div>
      <label className={styles.field}>
        <span className={styles.label}>{t('identifier')}</span>
        <input
          className="input"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder={t('identifierPlaceholder')}
          autoComplete="username"
          required
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>{t('appPassword')}</span>
        <input
          className="input"
          type="password"
          value={appPassword}
          onChange={(e) => setAppPassword(e.target.value)}
          placeholder={t('appPasswordPlaceholder')}
          autoComplete="off"
          required
        />
      </label>
      <p className={styles.hint}>{t('hint')}</p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.blueskyActions}>
        <button type="button" className="btn btn--ghost" onClick={onDone}>
          {t('cancel')}
        </button>
        <button type="submit" className="btn btn--primary" disabled={mutation.isPending}>
          {mutation.isPending ? t('connecting') : t('connect')}
        </button>
      </div>
    </form>
  );
}
