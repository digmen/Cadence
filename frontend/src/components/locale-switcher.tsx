'use client';

import { useTransition } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import styles from './locale-switcher.module.css';

export function LocaleSwitcher() {
  const locale = useLocale();
  const t = useTranslations('nav');
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function switchTo(next: string) {
    if (next === locale) return;
    // scroll:false keeps the viewport still; transition avoids a flash of layout jump.
    startTransition(() => {
      router.replace(pathname, { locale: next as (typeof routing.locales)[number], scroll: false });
    });
  }

  return (
    <div className={styles.group} role="group" aria-label={t('language')} data-pending={pending}>
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => switchTo(l)}
          aria-pressed={l === locale}
          className={l === locale ? `${styles.item} ${styles.active}` : styles.item}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
