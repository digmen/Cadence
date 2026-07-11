'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Link, useRouter, usePathname } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { MenuIcon, GiftIcon } from '../icons';
import { BrandLockup } from '../brand-mark';
import { Sidebar } from './sidebar';
import { ProfileMenu } from './profile-menu';
import { ComposeModal } from './compose-modal';
import styles from './app-shell.module.css';

type AppShellCtx = { openCompose: () => void };
const AppShellContext = createContext<AppShellCtx | null>(null);

export function useAppShell(): AppShellCtx {
  const ctx = useContext(AppShellContext);
  if (!ctx) throw new Error('useAppShell must be used within <AppShell>');
  return ctx;
}

/** Compact free-trial countdown in the top bar; links to the referrals page to earn more days. */
function TrialPill({ trialEndsAt }: { trialEndsAt: string }) {
  const t = useTranslations('app');
  const left = Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / 86_400_000));
  return (
    <Link href="/dashboard/referrals" className={styles.trialPill} title={t('trial.tooltip')}>
      <GiftIcon width={14} height={14} />
      <span>{t('trial.daysLeft', { count: left })}</span>
    </Link>
  );
}

/** Map the (locale-stripped) pathname to a title/nav key. */
const TITLE_KEYS: Record<string, string> = {
  '/dashboard': 'overview',
  '/dashboard/analytics': 'analytics',
  '/dashboard/accounts': 'accounts',
  '/dashboard/referrals': 'referrals',
  '/dashboard/settings': 'settings',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations('app');
  const router = useRouter();
  const pathname = usePathname();
  const [composeOpen, setComposeOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);

  const me = useQuery({ queryKey: ['me'], queryFn: api.me, retry: false });

  // Real auth guard: expired/invalid token → back to login.
  useEffect(() => {
    if (me.isError && me.error instanceof ApiError && me.error.status === 401) {
      router.replace('/login');
    }
  }, [me.isError, me.error, router]);

  // Keep the session fresh proactively so the short-lived (15-min) access token rarely expires
  // mid-use — reloads and tab switches stay seamless, no surprise logout. Refresh when the tab
  // regains focus and every 12 minutes. All refreshes share one in-flight lock (api.refresh), so
  // they can never race into a double token-rotation. httpOnly cookies remain the source of truth.
  useEffect(() => {
    const id = setInterval(() => void api.refresh(), 12 * 60 * 1000);
    const onFocus = () => void api.refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => {
    setNavOpen(false);
  }, [pathname]);

  if (me.isLoading) {
    return <div className={styles.loading}>{t('loading')}</div>;
  }
  if (!me.isSuccess) return null;

  // Exact match first; nested pages (e.g. /dashboard/accounts/threads) inherit their section title.
  const titleKey =
    TITLE_KEYS[pathname] ??
    Object.entries(TITLE_KEYS).find(([p]) => p !== '/dashboard' && pathname.startsWith(p))?.[1] ??
    'overview';

  return (
    <AppShellContext.Provider value={{ openCompose: () => setComposeOpen(true) }}>
      <div className={styles.shell}>
        {navOpen && <div className={styles.scrim} onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <Sidebar className={navOpen ? styles.sidebarOpen : undefined} onCompose={() => setComposeOpen(true)} />

        <div className={styles.mainCol}>
          <header className={styles.topbar}>
            <div className={styles.topLeft}>
              <button
                type="button"
                className={`${styles.iconBtn} ${styles.menuBtn}`}
                onClick={() => setNavOpen(true)}
                aria-label={t('nav.menu')}
              >
                <MenuIcon width={20} height={20} />
              </button>
              {/* Logo in the bar — visible on mobile where the sidebar is hidden. */}
              <Link href="/dashboard" className={styles.topBrand} aria-label="Cadence">
                <BrandLockup />
              </Link>
              <span className={styles.pageTitle}>{t(`nav.${titleKey}`)}</span>
            </div>
            <div className={styles.topRight}>
              <TrialPill trialEndsAt={me.data.user.trialEndsAt} />
              <ProfileMenu user={me.data.user} />
            </div>
          </header>

          <div className={styles.content}>
            <div className={styles.contentInner}>{children}</div>
          </div>
        </div>
      </div>

      <ComposeModal open={composeOpen} onClose={() => setComposeOpen(false)} />
    </AppShellContext.Provider>
  );
}
