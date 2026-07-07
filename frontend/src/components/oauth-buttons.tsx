'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { api } from '@/lib/api';
import { GoogleGlyph, GithubGlyph, FacebookGlyph } from './icons';
import styles from './auth-form.module.css';

const PROVIDERS = [
  { id: 'google', label: 'Google', Glyph: GoogleGlyph },
  { id: 'github', label: 'GitHub', Glyph: GithubGlyph },
  { id: 'facebook', label: 'Facebook', Glyph: FacebookGlyph },
] as const;

export function OAuthButtons() {
  const t = useTranslations('auth');
  const { data } = useQuery({ queryKey: ['providers'], queryFn: api.providers });

  return (
    <div className={styles.oauth}>
      {PROVIDERS.map(({ id, label, Glyph }) => {
        const enabled = data?.[id] ?? false;
        return (
          <a
            key={id}
            href={enabled ? api.oauthUrl(id) : undefined}
            aria-disabled={!enabled}
            title={enabled ? undefined : t('providerDisabled')}
            className={enabled ? 'btn btn--secondary btn--block' : `btn btn--secondary btn--block ${styles.disabled}`}
            onClick={(e) => {
              if (!enabled) e.preventDefault();
            }}
          >
            <Glyph width={18} height={18} />
            {t('continueWith', { provider: label })}
          </a>
        );
      })}
    </div>
  );
}
