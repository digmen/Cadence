'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { CheckIcon, CopyIcon, BlueskyGlyph } from '../icons';
import { FadeIn } from '../motion';
import styles from './referrals.module.css';

function daysLeft(iso: string): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}

export function ReferralsPanel() {
  const t = useTranslations('referrals');
  const locale = useLocale();
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const ref = useQuery({ queryKey: ['referrals'], queryFn: api.referrals });

  const share = useMutation({
    mutationFn: () => api.shareReferral(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['referrals'] });
      qc.invalidateQueries({ queryKey: ['me'] });
    },
  });

  const link = useMemo(() => {
    if (!ref.data) return '';
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/${locale}/register?ref=${ref.data.code}`;
  }, [ref.data, locale]);

  if (!ref.data) return null;
  const d = ref.data;
  const left = daysLeft(d.trialEndsAt);
  const pct = Math.min(100, Math.round((d.bonusDays / d.bonusCap) * 100));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked — ignore */
    }
  };

  return (
    <FadeIn className={styles.wrap}>
      <div className={styles.head}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.subtitle}>{t('subtitle')}</p>
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.statNum}>{left}</span>
          <span className={styles.statLabel}>{t('daysLeft')}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statNum}>{d.referralCount}</span>
          <span className={styles.statLabel}>{t('friends')}</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.statNum}>+{d.bonusDays}</span>
          <span className={styles.statLabel}>{t('bonusDays')}</span>
        </div>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>{t('yourLink')}</h2>
        <p className={styles.cardLead}>{t('linkLead')}</p>
        <div className={styles.linkRow}>
          <input
            className={styles.linkInput}
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button type="button" className="btn btn--primary" onClick={copy}>
            {copied ? <CheckIcon width={16} height={16} /> : <CopyIcon width={16} height={16} />}
            {copied ? t('copied') : t('copy')}
          </button>
        </div>
        <div className={styles.progress} aria-hidden="true">
          <div className={styles.progressBar} style={{ width: `${pct}%` }} />
        </div>
        <p className={styles.progressLabel}>{t('capNote', { cap: d.bonusCap })}</p>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>{t('shareTitle')}</h2>
        <p className={styles.cardLead}>{t('shareLead')}</p>
        {d.shareBonusClaimed ? (
          <span className={styles.claimed}>
            <CheckIcon width={16} height={16} /> {t('shareClaimed')}
          </span>
        ) : (
          <button
            type="button"
            className="btn btn--secondary"
            disabled={!d.hasBluesky || share.isPending}
            onClick={() => share.mutate()}
            title={d.hasBluesky ? undefined : t('shareNeedsBluesky')}
          >
            <BlueskyGlyph width={16} height={16} /> {share.isPending ? t('sharing') : t('shareCta')}
          </button>
        )}
        {!d.hasBluesky && !d.shareBonusClaimed && <p className={styles.hint}>{t('shareNeedsBluesky')}</p>}
        {share.isError && <p className={styles.err}>{t('shareError')}</p>}
      </div>

      <ul className={styles.rules}>
        <li>{t('rule1')}</li>
        <li>{t('rule2')}</li>
        <li>{t('rule3')}</li>
      </ul>
    </FadeIn>
  );
}
