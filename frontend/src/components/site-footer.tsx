import { useTranslations } from 'next-intl';
import styles from './site-footer.module.css';

export function SiteFooter() {
  const t = useTranslations('footer');
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.inner}`}>
        <span>{t('privacy')}</span>
        <span aria-hidden="true">·</span>
        <span>
          {t('by')} <strong>{t('brand')}</strong>
        </span>
      </div>
    </footer>
  );
}
