'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { api, mediaSrc, type MediaView, type SocialAccount } from '@/lib/api';
import { PLATFORM_GLYPHS, ArrowRightIcon, CheckIcon, PlusIcon, CloseIcon } from './icons';
import styles from './posts.module.css';

const LIMIT = 300;
const MAX_MEDIA = 4;
const TARGETS_KEY = 'cadence-compose-targets';

export function Composer({ accounts, onPosted }: { accounts: SocialAccount[]; onPosted?: () => void }) {
  const t = useTranslations('compose');
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState<'now' | 'schedule'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [media, setMedia] = useState<MediaView[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Restore the last-used destination selection, keeping only still-connected accounts.
  useEffect(() => {
    const ids = new Set(accounts.map((a) => a.id));
    try {
      const saved = JSON.parse(localStorage.getItem(TARGETS_KEY) ?? '[]') as string[];
      const restored = saved.filter((id) => ids.has(id));
      if (restored.length) setSelected(restored);
    } catch {
      /* ignore malformed storage */
    }
  }, [accounts]);

  function persist(next: string[]) {
    try {
      localStorage.setItem(TARGETS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  const mutation = useMutation({
    mutationFn: () =>
      api.createPost({
        text,
        connectionIds: selected,
        mediaIds: media.map((m) => m.id),
        publishNow: mode === 'now',
        scheduledAt: mode === 'schedule' && scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
      }),
    onSuccess: () => {
      setText('');
      setMedia([]);
      setScheduledAt('');
      setMode('now');
      qc.invalidateQueries({ queryKey: ['posts'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      onPosted?.();
    },
    onError: () => setError(t('errorGeneric')),
  });

  function toggle(id: string) {
    setSelected((s) => {
      const next = s.includes(id) ? s.filter((x) => x !== id) : [...s, id];
      persist(next);
      return next;
    });
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const room = MAX_MEDIA - media.length;
    const picked = Array.from(files).slice(0, room);
    setUploading(true);
    try {
      for (const file of picked) {
        const uploaded = await api.uploadMedia(file);
        setMedia((m) => [...m, uploaded]);
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : t('errorMedia'));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function removeMedia(id: string) {
    setMedia((m) => m.filter((x) => x.id !== id));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!text.trim() && media.length === 0) return setError(t('errorText'));
    if (selected.length === 0) return setError(t('errorAccounts'));
    mutation.mutate();
  }

  const remaining = LIMIT - text.length;

  if (accounts.length === 0) {
    return (
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>{t('title')}</h2>
        <p className={styles.muted}>{t('noAccounts')}</p>
        <Link href="/dashboard/accounts" className="btn btn--primary" onClick={onPosted}>
          {t('connectCta')} <ArrowRightIcon width={16} height={16} />
        </Link>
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

      {/* Media */}
      <div className={styles.mediaRow}>
        {media.map((m) => (
          <div key={m.id} className={styles.mediaThumb}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.mediaImg} src={mediaSrc(m.url)} alt={m.altText ?? ''} />
            <button
              type="button"
              className={styles.removeMedia}
              onClick={() => removeMedia(m.id)}
              aria-label={t('removeMedia')}
            >
              <CloseIcon width={14} height={14} />
            </button>
          </div>
        ))}
        {media.length < MAX_MEDIA && (
          <button
            type="button"
            className={styles.addMedia}
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            <PlusIcon width={18} height={18} />
            <span>{uploading ? t('uploading') : t('addImage')}</span>
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          hidden
          onChange={(e) => onFiles(e.target.files)}
        />
      </div>

      {/* Destinations — remembered checkmark list */}
      <span className={styles.label}>{t('accounts')}</span>
      <div className={styles.accountList}>
        {accounts.map((a) => {
          const Glyph = PLATFORM_GLYPHS[a.platform];
          const on = selected.includes(a.id);
          return (
            <button
              type="button"
              key={a.id}
              onClick={() => toggle(a.id)}
              aria-pressed={on}
              className={on ? `${styles.accountRow} ${styles.accountRowOn}` : styles.accountRow}
            >
              <span className={styles.check} aria-hidden="true">
                {on ? <CheckIcon width={13} height={13} /> : null}
              </span>
              {Glyph ? <Glyph width={17} height={17} /> : null}
              <span className={styles.accountName}>{a.displayName ?? a.platform}</span>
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

      <button type="submit" className="btn btn--primary" disabled={mutation.isPending || uploading}>
        {mutation.isPending ? t('publishing') : mode === 'now' ? t('submitNow') : t('submitSchedule')}
      </button>
    </form>
  );
}
