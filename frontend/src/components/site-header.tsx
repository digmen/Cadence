import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { LocaleSwitcher } from './locale-switcher';
import { ThemeToggle } from './theme-toggle';
import { BrandLockup } from './brand-mark';
import styles from './site-header.module.css';

export function SiteHeader() {
  const t = useTranslations('nav');
  return (
    <header className={styles.header}>
      <div className={`container ${styles.inner}`}>
        <Link href="/" className={styles.brand} aria-label="Cadence">
          <BrandLockup />
        </Link>
        <nav className={styles.nav} aria-label="Primary">
          <div className={styles.controls}>
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
          <Link href="/login" className={styles.link}>
            {t('login')}
          </Link>
          <Link href="/register" className="btn btn--primary">
            {t('register')}
          </Link>
        </nav>
      </div>
    </header>
  );
}
