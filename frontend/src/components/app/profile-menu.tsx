'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/i18n/navigation';
import { api, type PublicUser } from '@/lib/api';
import { LocaleSwitcher } from '../locale-switcher';
import { ThemeToggle } from '../theme-toggle';
import { ChevronDownIcon, SettingsIcon, LogOutIcon } from '../icons';
import styles from './profile-menu.module.css';

function initials(user: PublicUser): string {
  const name = user.name?.trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2);
    return letters.toUpperCase();
  }
  // No name → derive from the email's local part (e.g. ann.blake → "AB", digmen68 → "DI").
  const local = (user.email || '?').replace(/@.*/, '');
  const parts = local.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[1][0] : local.slice(0, 2);
  return letters.toUpperCase();
}

/** Short display label for the trigger: first name (or email local-part). */
function shortName(user: PublicUser): string {
  const name = user.name?.trim();
  if (name) return name.split(/\s+/)[0];
  return (user.email || '').replace(/@.*/, '');
}

/** Deterministic pleasant hue from the email so each account gets a stable avatar color. */
function avatarHue(user: PublicUser): number {
  const key = user.email || user.id || '';
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 360;
  return h;
}

export function ProfileMenu({ user }: { user: PublicUser }) {
  const t = useTranslations('app.profile');
  const qc = useQueryClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const showImg = Boolean(user.avatarUrl) && !imgFailed;
  const hue = avatarHue(user);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  async function logout() {
    try {
      await api.logout();
    } finally {
      qc.clear();
      router.replace('/login');
    }
  }

  return (
    <div className={styles.wrap} ref={ref}>
      <button
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
      >
        {showImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className={styles.avatarImg}
            src={user.avatarUrl as string}
            alt=""
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span
            className={styles.avatar}
            aria-hidden="true"
            style={{ background: `hsl(${hue} 62% 45%)` }}
          >
            {initials(user)}
          </span>
        )}
        <span className={styles.triggerName}>{shortName(user)}</span>
        <ChevronDownIcon width={16} height={16} className={styles.chevron} />
      </button>

      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.identity}>
            <span className={styles.signedIn}>{t('signedInAs')}</span>
            {user.name?.trim() && <span className={styles.name}>{user.name}</span>}
            <span className={styles.email}>{user.email}</span>
          </div>

          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('language')}</span>
            <LocaleSwitcher />
          </div>
          <div className={styles.row}>
            <span className={styles.rowLabel}>{t('theme')}</span>
            <ThemeToggle />
          </div>

          <div className={styles.sep} />

          <Link
            href="/dashboard/settings"
            className={styles.menuItem}
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            <SettingsIcon width={17} height={17} /> {t('settings')}
          </Link>
          <button type="button" className={styles.menuItem} role="menuitem" onClick={logout}>
            <LogOutIcon width={17} height={17} /> {t('logout')}
          </button>
        </div>
      )}
    </div>
  );
}
