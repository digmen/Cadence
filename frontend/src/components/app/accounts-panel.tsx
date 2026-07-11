'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { api } from '@/lib/api';
import { PLATFORM_GLYPHS, SearchIcon, CheckIcon, PlusIcon, CloseIcon } from '../icons';
import styles from '../dashboard.module.css';

export function AccountsPanel() {
  const t = useTranslations('dashboard');
  const tc = useTranslations('connect');
  const qc = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const available = useQuery({ queryKey: ['available'], queryFn: api.availablePlatforms });
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: api.listAccounts });

  // Server-side search over the HTTP QUERY endpoint, with a client-side fallback if it's unreachable.
  const results = useQuery({
    queryKey: ['search', search],
    queryFn: () => api.searchPlatforms({ q: search, limit: 20 }),
    retry: false,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['accounts'] });
    qc.invalidateQueries({ queryKey: ['available'] });
  };
  const disconnect = useMutation({
    mutationFn: (id: string) => api.disconnect(id),
    onSuccess: () => {
      setBanner(null);
      invalidate();
    },
    onError: () => setBanner({ kind: 'err', text: t('disconnectError') }),
  });
  const connect = useMutation({
    mutationFn: (p: string) => api.connect(p),
    onSuccess: (res) => {
      if (res.mode === 'oauth' && res.authorizationUrl) {
        window.location.href = res.authorizationUrl; // hand off to the platform's consent screen
        return;
      }
      invalidate();
    },
  });

  // Surface the OAuth callback result (?connected= / ?error=) then clean it out of the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const connected = params.get('connected');
    const error = params.get('error');
    if (connected) {
      setBanner({ kind: 'ok', text: tc('connected', { platform: connected }) });
      invalidate();
    } else if (error) {
      setBanner({ kind: 'err', text: tc('errorGeneric', { platform: error }) });
    }
    if (connected || error) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = search.trim().toLowerCase();
  const serverIds = results.data ? new Set(results.data.results.map((r) => r.id)) : null;
  const platforms = (available.data ?? []).filter((p) => {
    if (!q) return true;
    if (serverIds) return serverIds.has(p.id);
    return p.label.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
  });
  const connectedAccounts = accounts.data ?? [];

  return (
    <div>
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>
            {t('subtitle')}{' '}
            <span className={styles.count}>{t('connectedCount', { count: connectedAccounts.length })}</span>
          </p>
        </div>
      </header>

      {banner && (
        <p className={banner.kind === 'ok' ? styles.bannerOk : styles.bannerErr} role="status">
          {banner.text}
          <button type="button" className={styles.bannerClose} onClick={() => setBanner(null)} aria-label="×">
            ✕
          </button>
        </p>
      )}

      <div className={styles.searchWrap}>
        <SearchIcon width={18} height={18} className={styles.searchIcon} />
        <input
          className={`input ${styles.search}`}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchTitle')}
        />
      </div>

      {!available.data ? (
        <ul className={styles.grid} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <li key={i} className={`skeleton ${styles.skelCard}`} />
          ))}
        </ul>
      ) : platforms.length === 0 ? (
        <p className={styles.empty}>{t('empty')}</p>
      ) : (
        <ul className={styles.grid}>
          {platforms.map((p) => {
            const Glyph = PLATFORM_GLYPHS[p.id];
            const conn = connectedAccounts.find((a) => a.platform === p.id);
            return (
              <li key={p.id} className={`${styles.item} ${conn ? styles.itemActive : ''}`}>
                {/* The card identity drills into the platform's detail page (status + guide). */}
                <Link href={`/dashboard/accounts/${p.id}`} className={styles.itemLink}>
                  <div className={styles.itemHead}>
                    <span className={styles.glyph}>{Glyph ? <Glyph width={22} height={22} /> : null}</span>
                    {conn ? (
                      <span className={`badge ${styles.connectedBadge}`}>
                        <CheckIcon width={13} height={13} /> {t('connected')}
                      </span>
                    ) : p.mode === 'oauth' ? (
                      <span className="badge">{tc('oauthReady')}</span>
                    ) : null}
                  </div>

                  <div className={styles.itemMeta}>
                    <span className={styles.platform}>{p.label}</span>
                    {conn?.displayName ? <span className={styles.handle}>{conn.displayName}</span> : null}
                    {conn?.demo ? <span className="badge">{t('demoBadge')}</span> : null}
                  </div>
                </Link>

                {conn ? (
                  <button
                    type="button"
                    className="btn btn--ghost btn--block"
                    onClick={() => disconnect.mutate(conn.id)}
                    disabled={disconnect.isPending}
                  >
                    <CloseIcon width={16} height={16} />{' '}
                    {disconnect.isPending && disconnect.variables === conn.id
                      ? t('disconnecting')
                      : t('disconnect')}
                  </button>
                ) : p.mode === 'oauth' ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--block"
                    onClick={() => connect.mutate(p.id)}
                    disabled={connect.isPending}
                  >
                    <PlusIcon width={16} height={16} /> {t('connect')}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--secondary btn--block"
                    onClick={() => router.push(`/dashboard/accounts/${p.id}`)}
                  >
                    {p.mode === 'credentials' ? (
                      <>
                        <PlusIcon width={16} height={16} /> {t('connect')}
                      </>
                    ) : (
                      tc('howTo')
                    )}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
