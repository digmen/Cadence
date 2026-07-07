'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { PLATFORM_GLYPHS, SearchIcon, CheckIcon, PlusIcon, CloseIcon } from './icons';
import { Composer } from './composer';
import { PostsList } from './posts-list';
import { BlueskyConnect } from './bluesky-connect';
import styles from './dashboard.module.css';

export function DashboardClient() {
  const t = useTranslations('dashboard');
  const router = useRouter();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [showBluesky, setShowBluesky] = useState(false);

  const me = useQuery({ queryKey: ['me'], queryFn: api.me, retry: false });
  const available = useQuery({ queryKey: ['available'], queryFn: api.availablePlatforms, enabled: me.isSuccess });
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: api.listAccounts, enabled: me.isSuccess });

  const results = useQuery({
    queryKey: ['search', search],
    queryFn: () => api.searchPlatforms({ q: search, limit: 20 }),
    enabled: me.isSuccess,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['accounts'] });
    qc.invalidateQueries({ queryKey: ['available'] });
  };
  const connect = useMutation({ mutationFn: (p: string) => api.connect(p), onSuccess: invalidate });
  const disconnect = useMutation({ mutationFn: (id: string) => api.disconnect(id), onSuccess: invalidate });

  useEffect(() => {
    if (me.isError && me.error instanceof ApiError && me.error.status === 401) {
      router.replace('/login');
    }
  }, [me.isError, me.error, router]);

  async function logout() {
    await api.logout();
    qc.clear();
    router.replace('/login');
  }

  if (me.isLoading) return <p className={styles.loading}>{t('loading')}</p>;
  if (!me.isSuccess) return null;

  const searchIds = new Set(results.data?.results.map((r) => r.id));
  const platforms = (available.data ?? []).filter((p) => !search || searchIds.has(p.id));
  const connectedAccounts = accounts.data ?? [];

  return (
    <section className={styles.wrap}>
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>
            {t('subtitle')}{' '}
            <span className={styles.count}>{t('connectedCount', { count: connectedAccounts.length })}</span>
          </p>
        </div>
        <button type="button" className="btn btn--secondary" onClick={logout}>
          {t('logout')}
        </button>
      </header>

      {/* Composer */}
      <Composer accounts={connectedAccounts} />

      {/* Bluesky connect form */}
      {showBluesky && <BlueskyConnect onDone={() => setShowBluesky(false)} />}

      {/* Accounts */}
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

      {platforms.length === 0 ? (
        <p className={styles.empty}>{t('empty')}</p>
      ) : (
        <ul className={styles.grid}>
          {platforms.map((p) => {
            const Glyph = PLATFORM_GLYPHS[p.id];
            const conn = connectedAccounts.find((a) => a.platform === p.id);
            const isBluesky = p.id === 'bluesky';
            return (
              <li key={p.id} className={`${styles.item} ${conn ? styles.itemActive : ''}`}>
                <div className={styles.itemHead}>
                  <span className={styles.glyph}>{Glyph ? <Glyph width={22} height={22} /> : null}</span>
                  {conn ? (
                    <span className={`badge ${styles.connectedBadge}`}>
                      <CheckIcon width={13} height={13} /> {t('connected')}
                    </span>
                  ) : null}
                </div>

                <div className={styles.itemMeta}>
                  <span className={styles.platform}>{p.label}</span>
                  {conn?.demo ? <span className="badge">{t('demoBadge')}</span> : null}
                </div>

                {conn ? (
                  <button
                    type="button"
                    className="btn btn--ghost btn--block"
                    onClick={() => disconnect.mutate(conn.id)}
                    disabled={disconnect.isPending}
                  >
                    <CloseIcon width={16} height={16} /> {t('disconnect')}
                  </button>
                ) : isBluesky ? (
                  <button
                    type="button"
                    className="btn btn--primary btn--block"
                    onClick={() => setShowBluesky(true)}
                  >
                    <PlusIcon width={16} height={16} /> {t('connect')}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn--secondary btn--block"
                    onClick={() => connect.mutate(p.id)}
                    disabled={connect.isPending}
                  >
                    <PlusIcon width={16} height={16} /> {t('connect')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Posts */}
      <PostsList />
    </section>
  );
}
