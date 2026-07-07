import { useTranslations } from 'next-intl';
import {
  InstagramGlyph,
  XGlyph,
  LinkedInGlyph,
  YouTubeGlyph,
  TikTokGlyph,
  BlueskyGlyph,
  CalendarIcon,
  CheckIcon,
} from '@/components/icons';
import styles from './hero-mock.module.css';

/** A monochrome CSS/SVG mock of the app — gives the hero a real product feel (no images). */
export function HeroMock() {
  const t = useTranslations('landing.mock');
  return (
    <div className={styles.window} role="img" aria-label="Cadence app preview">
      <div className={styles.bar}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.barTitle}>Cadence</span>
      </div>
      <div className={styles.body}>
        <aside className={styles.side}>
          <span className={`${styles.sideItem} ${styles.sideActive}`}>
            <CalendarIcon width={16} height={16} />
          </span>
          <span className={styles.sideGlyph}>
            <InstagramGlyph width={16} height={16} />
          </span>
          <span className={styles.sideGlyph}>
            <XGlyph width={16} height={16} />
          </span>
          <span className={styles.sideGlyph}>
            <LinkedInGlyph width={16} height={16} />
          </span>
          <span className={styles.sideGlyph}>
            <TikTokGlyph width={16} height={16} />
          </span>
          <span className={styles.sideGlyph}>
            <YouTubeGlyph width={16} height={16} />
          </span>
          <span className={styles.sideGlyph}>
            <BlueskyGlyph width={16} height={16} />
          </span>
        </aside>
        <div className={styles.main}>
          <div className={styles.mainHead}>
            <span className={styles.mainTitle}>{t('queue')}</span>
          </div>

          <article className={styles.post}>
            <span className={styles.avatar}>
              <InstagramGlyph width={18} height={18} />
            </span>
            <div className={styles.postBody}>
              <span className={styles.caption}>{t('caption')}</span>
              <span className={styles.time}>{t('today')}</span>
            </div>
            <span className={`${styles.status} ${styles.ok}`}>
              <CheckIcon width={13} height={13} /> {t('scheduled')}
            </span>
          </article>

          <article className={styles.post}>
            <span className={styles.avatar}>
              <XGlyph width={16} height={16} />
            </span>
            <div className={styles.postBody}>
              <span className={styles.line} />
              <span className={styles.time}>{t('tomorrow')}</span>
            </div>
            <span className={styles.status}>{t('draft')}</span>
          </article>

          <article className={`${styles.post} ${styles.ghost}`}>
            <span className={styles.avatar}>
              <LinkedInGlyph width={16} height={16} />
            </span>
            <div className={styles.postBody}>
              <span className={styles.line} style={{ width: '55%' }} />
              <span className={styles.lineSm} />
            </div>
            <span className={`${styles.status} ${styles.ok}`}>
              <CheckIcon width={13} height={13} /> {t('scheduled')}
            </span>
          </article>
        </div>
      </div>
    </div>
  );
}
