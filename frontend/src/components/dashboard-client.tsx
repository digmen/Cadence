'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import styles from './dashboard.module.css';

export function DashboardClient() {
  const t = useTranslations('dashboard');
  const router = useRouter();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const me = useQuery({ queryKey: ['me'], queryFn: api.me, retry: false });
  const available = useQuery({
    queryKey: ['available'],
    queryFn: api.availablePlatforms,
    enabled: me.isSuccess,
  });
  const accounts = useQuery({ queryKey: ['accounts'], queryFn: api.listAccounts, enabled: me.isSuccess });

  // Platform search via the HTTP QUERY method.
  const results = useQuery({
    queryKey: ['search', search],
    queryFn: () => api.searchPlatforms({ q: search, limit: 20 }),
    enabled: me.isSuccess,
  });

  const connect = useMutation({
    mutationFn: (platform: string) => api.connect(platform),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['available'] });
    },
  });
  const disconnect = useMutation({
    mutationFn: (id: string) => api.disconnect(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      qc.invalidateQueries({ queryKey: ['available'] });
    },
  });

  // Redirect to login when unauthenticated.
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

  return (
    <section className={styles.wrap}>
      <header className={styles.head}>
        <div>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>
        <button type="button" className="btn btn--ghost" onClick={logout}>
          {t('logout')}
        </button>
      </header>

      <label className={styles.searchField}>
        <span className="visually-hidden">{t('searchTitle')}</span>
        <input
          className={styles.search}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchPlaceholder')}
        />
      </label>

      <ul className={styles.grid}>
        {platforms.map((p) => {
          const connected = accounts.data?.find((a) => a.platform === p.id);
          return (
            <li key={p.id} className={styles.item}>
              <div className={styles.itemHead}>
                <span className={styles.platform}>{p.label}</span>
                {connected?.demo && <span className={styles.badge}>{t('demoBadge')}</span>}
              </div>
              {connected ? (
                <button
                  type="button"
                  className="btn btn--ghost btn--block"
                  onClick={() => disconnect.mutate(connected.id)}
                  disabled={disconnect.isPending}
                >
                  {t('disconnect')}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--primary btn--block"
                  onClick={() => connect.mutate(p.id)}
                  disabled={connect.isPending}
                >
                  {t('connect')}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
