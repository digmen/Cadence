'use client';

import { useTranslations } from 'next-intl';
import styles from './analytics.module.css';

type Point = { date: string; likes: number; reposts: number; replies: number };

const W = 720;
const H = 200;
const PAD = 8;

const SERIES = [
  { key: 'likes' as const, color: 'var(--accent)', label: 'likes' },
  { key: 'reposts' as const, color: '#14b8a6', label: 'reposts' },
  { key: 'replies' as const, color: '#f59e0b', label: 'replies' },
];

function path(points: Point[], key: 'likes' | 'reposts' | 'replies', max: number): string {
  const n = points.length;
  if (n === 0) return '';
  const stepX = (W - PAD * 2) / Math.max(1, n - 1);
  return points
    .map((p, i) => {
      const x = PAD + i * stepX;
      const y = H - PAD - (max <= 0 ? 0 : (p[key] / max) * (H - PAD * 2));
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

/** Lightweight inline-SVG multi-line chart of engagement over time (no chart library). */
export function EngagementChart({ data }: { data: Point[] }) {
  const t = useTranslations('analytics');
  const max = data.reduce((m, p) => Math.max(m, p.likes, p.reposts, p.replies), 0);
  const hasEngagement = max > 0;

  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>{t('engagementTitle')}</h2>
      {!hasEngagement ? (
        <p className={styles.empty}>{t('noEngagement')}</p>
      ) : (
        <>
          <svg className={styles.chartSvg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img">
            <g className={styles.grid}>
              {[0.25, 0.5, 0.75].map((f) => (
                <line key={f} x1={PAD} x2={W - PAD} y1={H * f} y2={H * f} />
              ))}
            </g>
            {SERIES.map((s) => (
              <path
                key={s.key}
                d={path(data, s.key, max)}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
          </svg>
          <div className={styles.chartLegend}>
            {SERIES.map((s) => (
              <span key={s.key} className={styles.legendItem}>
                <span className={styles.swatch} style={{ background: s.color }} />
                {t(`metric.${s.label}`)}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
