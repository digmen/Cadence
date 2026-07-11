'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { ActivityHeatmap } from './activity-heatmap';
import { EngagementChart } from './engagement-chart';
import { FadeIn } from '../motion';
import { RefreshIcon } from '../icons';
import styles from './analytics.module.css';

const RANGES = [30, 90, 180] as const;

export function AnalyticsPanel() {
  const t = useTranslations('analytics');
  const tp = useTranslations('posts');
  const format = useFormatter();
  const qc = useQueryClient();
  const [range, setRange] = useState<number>(180);

  const analytics = useQuery({
    queryKey: ['analytics', range],
    queryFn: () => api.analytics(range),
  });

  // Pull fresh like/repost/reply counts from the networks, then re-read the charts.
  const refresh = useMutation({
    mutationFn: () => api.refreshMetrics(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['analytics'] }),
  });

  const totals = analytics.data?.totals;
  const stats = totals
    ? [
        { value: totals.posts, label: t('stat.posts') },
        { value: totals.published, label: t('stat.published') },
        { value: totals.likes, label: t('stat.likes') },
        { value: totals.reposts, label: t('stat.reposts') },
        { value: totals.replies, label: t('stat.replies') },
      ]
    : [];

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h1 className={styles.title}>{t('title')}</h1>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>
        <div className={styles.headActions}>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => refresh.mutate()}
            disabled={refresh.isPending}
          >
            <RefreshIcon width={15} height={15} /> {refresh.isPending ? tp('refreshing') : tp('refresh')}
          </button>
          <div className={styles.ranges} role="group" aria-label={t('range')}>
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                className={r === range ? `${styles.range} ${styles.rangeOn}` : styles.range}
                onClick={() => setRange(r)}
                aria-pressed={r === range}
              >
                {t('days', { count: r })}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!analytics.data ? (
        <p className={styles.empty}>{t('loading')}</p>
      ) : totals && totals.posts === 0 ? (
        <p className={styles.empty}>{t('empty')}</p>
      ) : (
        <>
          <FadeIn className={styles.stats}>
            {stats.map((s) => (
              <div key={s.label} className={styles.stat}>
                <div className={styles.statValue}>{format.number(s.value)}</div>
                <div className={styles.statLabel}>{s.label}</div>
              </div>
            ))}
          </FadeIn>
          <FadeIn delay={0.08}>
            <ActivityHeatmap data={analytics.data.heatmap} />
          </FadeIn>
          <FadeIn delay={0.16}>
            <EngagementChart data={analytics.data.series} />
          </FadeIn>
        </>
      )}
    </div>
  );
}
