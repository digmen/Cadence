'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api, type SocialAccount } from '@/lib/api';
import { PLATFORM_GLYPHS } from './icons';
import styles from './posts.module.css';

const LIMIT = 300;

export function Composer({ accounts }: { accounts: SocialAccount[] }) {
  const t = useTranslations('compose');
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<'now' | 'schedule'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      api.createPost({
        text,
        connectionIds: selected,
        publishNow: mode === 'now',
        scheduledAt: mode === 'schedule' && scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      }),
    onSuccess: () => {
      setText('');
      setSelected([]);
      setScheduledAt('');
      setMode('now');
      qc.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: () => setError(t('errorGeneric')),
  });

  function toggle(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!text.trim()) return setError(t('errorText'));
    if (selected.length === 0) return setError(t('errorAccounts'));
    mutation.mutate();
  }

  const remaining = LIMIT - text.length;

  if (accounts.length === 0) {
    return (
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>{t('title')}</h2>
        <p className={styles.muted}>{t('noAccounts')}</p>
      </div>
    );
  }

  return (
    <form className={styles.card} onSubmit={submit}>
      <h2 className={styles.cardTitle}>{t('title')}</h2>

      <textarea
        className={`input ${styles.textarea}`}
        value={text}
        maxLength={LIMIT}
        onChange={(e) => setText(e.target.value)}
        placeholder={t('placeholder')}
        rows={3}
      />
      <div className={styles.counter}>{t('charsLeft', { count: remaining })}</div>

      <span className={styles.label}>{t('accounts')}</span>
      <div className={styles.accountPicker}>
        {accounts.map((a) => {
          const Glyph = PLATFORM_GLYPHS[a.platform];
          const on = selected.includes(a.id);
          return (
            <button
              type="button"
              key={a.id}
              onClick={() => toggle(a.id)}
              aria-pressed={on}
              className={on ? `${styles.chip} ${styles.chipOn}` : styles.chip}
            >
              {Glyph ? <Glyph width={16} height={16} /> : null}
              {a.displayName ?? a.platform}
            </button>
          );
        })}
      </div>

      <div className={styles.scheduleRow}>
        <div className={styles.segmented} role="group">
          <button
            type="button"
            className={mode === 'now' ? `${styles.seg} ${styles.segOn}` : styles.seg}
            onClick={() => setMode('now')}
            aria-pressed={mode === 'now'}
          >
            {t('now')}
          </button>
          <button
            type="button"
            className={mode === 'schedule' ? `${styles.seg} ${styles.segOn}` : styles.seg}
            onClick={() => setMode('schedule')}
            aria-pressed={mode === 'schedule'}
          >
            {t('schedule')}
          </button>
        </div>
        {mode === 'schedule' && (
          <input
            className={`input ${styles.datetime}`}
            type="datetime-local"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            required
          />
        )}
      </div>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}

      <button type="submit" className="btn btn--primary" disabled={mutation.isPending}>
        {mutation.isPending ? t('publishing') : mode === 'now' ? t('submitNow') : t('submitSchedule')}
      </button>
    </form>
  );
}
