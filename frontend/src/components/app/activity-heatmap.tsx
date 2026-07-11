'use client';

import { useLocale, useTranslations } from 'next-intl';
import styles from './analytics.module.css';

type Day = { date: string; count: number };

function level(count: number, max: number): number {
  if (count <= 0) return 0;
  if (max <= 0) return 1;
  return Math.min(4, Math.ceil((count / max) * 4));
}

const utc = (date: string) => new Date(`${date}T00:00:00Z`);

/** GitHub-style contribution heatmap: weeks as columns, month labels on top, weekdays on the left. */
export function ActivityHeatmap({ data }: { data: Day[] }) {
  const t = useTranslations('analytics');
  const locale = useLocale();
  if (data.length === 0) return null;

  const max = data.reduce((m, d) => Math.max(m, d.count), 0);

  // Pad to whole weeks (Sunday-first) so every column has 7 rows and days line up by weekday.
  const lead = utc(data[0].date).getUTCDay();
  const cells: (Day | null)[] = [...Array<null>(lead).fill(null), ...data];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Day | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  // One month label per column, shown only when the month changes (like GitHub).
  const monthFmt = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  let lastMonth = -1;
  const monthLabels = weeks.map((week) => {
    const firstReal = week.find((d): d is Day => d !== null);
    if (!firstReal) return '';
    const d = utc(firstReal.date);
    if (d.getUTCMonth() !== lastMonth) {
      lastMonth = d.getUTCMonth();
      return monthFmt.format(d);
    }
    return '';
  });

  // Weekday labels on the left (Mon / Wed / Fri). 2023-01-01 was a Sunday.
  const dayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const weekdayName = (dow: number) => dayFmt.format(new Date(Date.UTC(2023, 0, 1 + dow)));
  const labelledRows = new Set([1, 3, 5]);

  return (
    <div className={styles.card}>
      <h2 className={styles.cardTitle}>{t('activityTitle')}</h2>
      <div className={styles.heatScroll}>
        <div className={styles.heatGrid}>
          <div className={styles.heatCorner} aria-hidden="true" />

          <div
            className={styles.months}
            style={{ gridTemplateColumns: `repeat(${weeks.length}, var(--cell))` }}
            aria-hidden="true"
          >
            {monthLabels.map((label, i) => (
              <span key={i} className={styles.month}>
                {label}
              </span>
            ))}
          </div>

          <div className={styles.weekdays} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5, 6].map((dow) => (
              <span key={dow} className={styles.weekday}>
                {labelledRows.has(dow) ? weekdayName(dow) : ''}
              </span>
            ))}
          </div>

          <div className={styles.heat} role="img" aria-label={t('activityTitle')}>
            {weeks.map((week, wi) =>
              week.map((c, di) =>
                c === null ? (
                  <span key={`${wi}-${di}`} className={`${styles.cell} ${styles.cellEmpty}`} />
                ) : (
                  <span
                    key={c.date}
                    className={`${styles.cell} ${styles[`l${level(c.count, max)}`]}`}
                    title={t('activityCell', { count: c.count, date: c.date })}
                  />
                ),
              ),
            )}
          </div>
        </div>
      </div>
      <div className={styles.legend}>
        <span>{t('less')}</span>
        <span className={`${styles.cell} ${styles.l0}`} />
        <span className={`${styles.cell} ${styles.l1}`} />
        <span className={`${styles.cell} ${styles.l2}`} />
        <span className={`${styles.cell} ${styles.l3}`} />
        <span className={`${styles.cell} ${styles.l4}`} />
        <span>{t('more')}</span>
      </div>
    </div>
  );
}
