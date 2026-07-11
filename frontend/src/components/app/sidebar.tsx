'use client';

import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import { BrandLockup } from '../brand-mark';
import { HomeIcon, LayersIcon, SettingsIcon, PlusIcon, ChartIcon, GiftIcon } from '../icons';
import styles from './app-shell.module.css';

const NAV = [
  { href: '/dashboard', key: 'overview', Icon: HomeIcon, exact: true },
  { href: '/dashboard/analytics', key: 'analytics', Icon: ChartIcon, exact: false },
  { href: '/dashboard/accounts', key: 'accounts', Icon: LayersIcon, exact: false },
  { href: '/dashboard/referrals', key: 'referrals', Icon: GiftIcon, exact: false },
  { href: '/dashboard/settings', key: 'settings', Icon: SettingsIcon, exact: false },
] as const;

export function Sidebar({ className, onCompose }: { className?: string; onCompose: () => void }) {
  const t = useTranslations('app.nav');
  const pathname = usePathname();

  return (
    <aside className={`${styles.sidebar} ${className ?? ''}`}>
      <Link href="/dashboard" className={styles.brand} aria-label="Cadence">
        <BrandLockup />
      </Link>

      <button type="button" className={`btn btn--primary btn--block ${styles.newBtn}`} onClick={onCompose}>
        <PlusIcon width={16} height={16} />
        <span>{t('newPost')}</span>
      </button>

      <nav className={styles.nav} aria-label="App">
        {NAV.map(({ href, key, Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`${styles.navItem} ${active ? styles.navItemActive : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon width={18} height={18} /> {t(key)}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
