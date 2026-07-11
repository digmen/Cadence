import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { BrandMark } from './brand-mark';
import styles from './site-footer.module.css';

export function SiteFooter() {
  const t = useTranslations('footer');
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <BrandMark width={18} height={18} />
          <span>Cadence</span>
          <span className={styles.year}>© {year}</span>
        </div>
        <p className={styles.meta}>
          <Link href="/about" className={styles.link}>
            {t('about')}
          </Link>
          <span className={styles.dot} aria-hidden="true">
            ·
          </span>
          <Link href="/developers" className={styles.link}>
            {t('developers')}
          </Link>
          <span className={styles.dot} aria-hidden="true">
            ·
          </span>
          <Link href="/pricing" className={styles.link}>
            {t('pricing')}
          </Link>
          <span className={styles.dot} aria-hidden="true">
            ·
          </span>
          <Link href="/privacy" className={styles.link}>
            {t('privacy')}
          </Link>
          <span className={styles.dot} aria-hidden="true">
            ·
          </span>
          <Link href="/terms" className={styles.link}>
            {t('terms')}
          </Link>
          <span className={styles.dot} aria-hidden="true">
            ·
          </span>
          <span>
            {t('by')}{' '}
            <a
              href="https://github.com/digmen"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.link}
            >
              <strong>{t('brand')}</strong>
            </a>
          </span>
        </p>
      </div>
    </footer>
  );
}
