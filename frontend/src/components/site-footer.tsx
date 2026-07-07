import { useTranslations } from 'next-intl';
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
          <span>{t('privacy')}</span>
          <span className={styles.dot} aria-hidden="true">
            ·
          </span>
          <span>
            {t('by')} <strong>{t('brand')}</strong>
          </span>
        </p>
      </div>
    </footer>
  );
}
