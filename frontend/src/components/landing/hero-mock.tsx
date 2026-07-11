import { useTranslations } from 'next-intl';
import { BrandMark } from '@/components/brand-mark';
import {
  InstagramGlyph,
  XGlyph,
  LinkedInGlyph,
  HomeIcon,
  ChartIcon,
  LayersIcon,
  PlusIcon,
  GiftIcon,
  CheckIcon,
} from '@/components/icons';
import styles from './hero-mock.module.css';

/**
 * A faithful, always-dark CSS miniature of the real Cadence dashboard (sidebar + topbar +
 * publishing queue + activity heatmap) so the landing shows exactly what users get inside.
 * Deterministic markup only — no randomness, so SSR/client hydration always match.
 */
const HEAT_LEVELS = [
  0, 1, 0, 2, 3, 1, 0, 4, 2, 0, 1, 3, 0, 2, 4, 1, 0, 3, 2, 0,
  1, 4, 0, 2, 1, 3, 0, 1, 2, 4, 0, 1, 3, 0, 2, 1, 4, 2, 0, 3,
] as const;

export function HeroMock() {
  const t = useTranslations('landing.mock');
  const nav = useTranslations('app.nav');
  const st = useTranslations('posts.status');

  return (
    <div className={styles.window} role="img" aria-label="Cadence app preview">
      <div className={styles.bar}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.barTitle}>Cadence</span>
      </div>

      <div className={styles.body}>
        {/* Sidebar — mirrors the real app shell */}
        <aside className={styles.side}>
          <span className={styles.sideBrand}>
            <BrandMark width={16} height={16} />
          </span>
          <span className={styles.newBtn}>
            <PlusIcon width={13} height={13} />
            <span className={styles.navLabel}>{nav('newPost')}</span>
          </span>
          <span className={`${styles.navItem} ${styles.navActive}`}>
            <HomeIcon width={14} height={14} />
            <span className={styles.navLabel}>{nav('overview')}</span>
          </span>
          <span className={styles.navItem}>
            <ChartIcon width={14} height={14} />
            <span className={styles.navLabel}>{nav('analytics')}</span>
          </span>
          <span className={styles.navItem}>
            <LayersIcon width={14} height={14} />
            <span className={styles.navLabel}>{nav('accounts')}</span>
          </span>
        </aside>

        <div className={styles.main}>
          {/* Topbar — title, trial pill, avatar */}
          <div className={styles.topbar}>
            <span className={styles.mainTitle}>{nav('overview')}</span>
            <span className={styles.topEnd}>
              <span className={styles.trial}>
                <GiftIcon width={11} height={11} />
                {t('trial')}
              </span>
              <span className={styles.miniAvatar}>D</span>
            </span>
          </div>

          <span className={styles.queueTitle}>{t('queue')}</span>

          <article className={styles.post}>
            <span className={styles.avatar}>
              <InstagramGlyph width={16} height={16} />
            </span>
            <div className={styles.postBody}>
              <span className={styles.caption}>{t('caption')}</span>
              <span className={styles.time}>{t('today')}</span>
            </div>
            <span className={`${styles.status} ${styles.ok}`}>
              <CheckIcon width={12} height={12} /> {st('scheduled')}
            </span>
          </article>

          <article className={styles.post}>
            <span className={styles.avatar}>
              <XGlyph width={14} height={14} />
            </span>
            <div className={styles.postBody}>
              <span className={styles.line} />
              <span className={styles.time}>{t('tomorrow')}</span>
            </div>
            <span className={styles.status}>{st('draft')}</span>
          </article>

          <article className={styles.post}>
            <span className={styles.avatar}>
              <LinkedInGlyph width={14} height={14} />
            </span>
            <div className={styles.postBody}>
              <span className={styles.line} style={{ width: '55%' }} />
              <span className={styles.lineSm} />
            </div>
            <span className={`${styles.status} ${styles.published}`}>
              <CheckIcon width={12} height={12} /> {st('published')}
            </span>
          </article>

          {/* Activity heatmap strip — the GitHub-style analytics teaser */}
          <div className={styles.heat} aria-hidden="true">
            {HEAT_LEVELS.map((level, i) => (
              <span key={i} className={`${styles.heatCell} ${styles[`h${level}`]}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
