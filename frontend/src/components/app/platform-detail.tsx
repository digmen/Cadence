'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { BlueskyConnect } from '../bluesky-connect';
import { FadeIn } from '../motion';
import {
  PLATFORM_GLYPHS,
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  PlusIcon,
  CloseIcon,
} from '../icons';
import styles from './platform-detail.module.css';

/** Where the OAuth callback actually lives (the backend). Shown for copy-paste in guides. */
const CALLBACK_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

/** Platform developer-console URLs — the exact page the guide's steps start from. */
const CONSOLES: Record<string, string> = {
  threads: 'https://developers.facebook.com/apps/',
  instagram: 'https://developers.facebook.com/apps/',
  facebook: 'https://developers.facebook.com/apps/',
  x: 'https://developer.x.com/en/portal/dashboard',
  linkedin: 'https://www.linkedin.com/developers/apps',
  tiktok: 'https://developers.tiktok.com/apps/',
  youtube: 'https://console.cloud.google.com/apis/credentials',
  bluesky: 'https://bsky.app/settings/app-passwords',
};

/** Backend .env variable names each platform's keys go into. */
const ENV_VARS: Record<string, string[]> = {
  threads: ['META_APP_ID', 'META_APP_SECRET'],
  instagram: ['META_APP_ID', 'META_APP_SECRET'],
  facebook: ['META_APP_ID', 'META_APP_SECRET'],
  x: ['X_CLIENT_ID', 'X_CLIENT_SECRET'],
  linkedin: ['LINKEDIN_CLIENT_ID', 'LINKEDIN_CLIENT_SECRET'],
  tiktok: ['TIKTOK_CLIENT_ID', 'TIKTOK_CLIENT_SECRET'],
  youtube: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
};

function CopyField({ label, value }: { label: string; value: string }) {
  const t = useTranslations('connect');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <div className={styles.copyField}>
      <span className={styles.copyLabel}>{label}</span>
      <div className={styles.copyRow}>
        <code className={styles.copyValue}>{value}</code>
        <button type="button" className={styles.copyBtn} onClick={copy} aria-label={t('copy')}>
          {copied ? <CheckIcon width={15} height={15} /> : <CopyIcon width={15} height={15} />}
        </button>
      </div>
    </div>
  );
}

export function PlatformDetail({ platformId }: { platformId: string }) {
  const t = useTranslations('dashboard');
  const tc = useTranslations('connect');
  const qc = useQueryClient();
  const router = useRouter();

  const available = useQuery({ queryKey: ['available'], queryFn: api.availablePlatforms });
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: api.listAccounts });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['accounts'] });
    qc.invalidateQueries({ queryKey: ['available'] });
  };
  const disconnect = useMutation({
    mutationFn: (id: string) => api.disconnect(id),
    onSuccess: invalidate,
  });
  const connect = useMutation({
    mutationFn: () => api.connect(platformId),
    onSuccess: (res) => {
      if (res.mode === 'oauth' && res.authorizationUrl) {
        window.location.href = res.authorizationUrl;
        return;
      }
      invalidate();
    },
  });

  const platform = available.data?.find((p) => p.id === platformId);

  if (available.isSuccess && !platform) {
    router.replace('/dashboard/accounts');
    return null;
  }
  if (!platform) {
    return (
      <div className={styles.wrap}>
        <div className={`skeleton ${styles.skelHead}`} />
        <div className={`skeleton ${styles.skelBody}`} />
      </div>
    );
  }

  const Glyph = PLATFORM_GLYPHS[platform.id];
  const conns = (accounts.data ?? []).filter((a) => a.platform === platform.id);
  const connected = conns.length > 0;
  const isBluesky = platform.id === 'bluesky';
  const steps = tc.raw(`guides.${platform.id}.steps`) as string[];
  const envVars = ENV_VARS[platform.id] ?? [];

  return (
    <FadeIn className={styles.wrap}>
      <Link href="/dashboard/accounts" className={styles.back}>
        ← {t('backToAccounts')}
      </Link>

      {/* Header: identity + status + primary action */}
      <header className={styles.head}>
        <span className={styles.glyph}>{Glyph ? <Glyph width={30} height={30} /> : null}</span>
        <div className={styles.headMeta}>
          <h1 className={styles.title}>{platform.label}</h1>
          {connected ? (
            <span className={styles.statusOk}>
              <CheckIcon width={14} height={14} />
              {t('connected')}
              {conns[0].displayName ? <span className={styles.handle}>{conns[0].displayName}</span> : null}
              {conns[0].demo ? <span className="badge">{t('demoBadge')}</span> : null}
            </span>
          ) : (
            <span className={styles.statusOff}>{tc('notConnected')}</span>
          )}
        </div>
        <div className={styles.headActions}>
          {connected ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => disconnect.mutate(conns[0].id)}
              disabled={disconnect.isPending}
            >
              <CloseIcon width={16} height={16} />
              {disconnect.isPending ? t('disconnecting') : t('disconnect')}
            </button>
          ) : platform.mode === 'oauth' ? (
            <button
              type="button"
              className="btn btn--primary btn--lg"
              onClick={() => connect.mutate()}
              disabled={connect.isPending}
            >
              <PlusIcon width={17} height={17} /> {t('connect')}
            </button>
          ) : null}
        </div>
      </header>

      {/* Bluesky connects right here with an app password — no developer app needed. */}
      {isBluesky && !connected && <BlueskyConnect onDone={invalidate} />}

      {/* Step-by-step guide (ours — concrete URLs and button names, not "read the docs") */}
      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{tc('guideTitle', { platform: platform.label })}</h2>
        <p className={styles.intro}>{tc(`guides.${platform.id}.intro`)}</p>
        <ol className={styles.steps}>
          {steps.map((s, i) => (
            <li key={i} className={styles.step}>
              <span className={styles.num}>{i + 1}</span>
              <span className={styles.stepText}>{s}</span>
            </li>
          ))}
        </ol>

        {!isBluesky && (
          <div className={styles.copyGrid}>
            <CopyField label={tc('callbackUrl')} value={`${CALLBACK_BASE}/accounts/${platform.id}/callback`} />
            {envVars.map((v) => (
              <CopyField key={v} label={tc('envVar')} value={v} />
            ))}
          </div>
        )}

        <div className={styles.cardActions}>
          <a className="btn btn--secondary btn--sm" href={CONSOLES[platform.id]} target="_blank" rel="noreferrer">
            {tc('openConsole')} <ArrowRightIcon width={14} height={14} />
          </a>
          {!connected && !isBluesky && platform.mode === 'demo' && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => connect.mutate()}
              disabled={connect.isPending}
            >
              <PlusIcon width={14} height={14} /> {tc('connectDemo')}
            </button>
          )}
        </div>
        {!isBluesky && <p className={styles.note}>{tc('note', { platform: platform.label })}</p>}
      </section>
    </FadeIn>
  );
}
