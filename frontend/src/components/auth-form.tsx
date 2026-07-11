'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, Link } from '@/i18n/navigation';
import { api, ApiError } from '@/lib/api';
import { OAuthButtons } from './oauth-buttons';
import { FadeIn } from './motion';
import styles from './auth-form.module.css';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const t = useTranslations('auth');
  const locale = useLocale();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [ref, setRef] = useState<string | null>(null);

  // Pick up an invite code from ?ref= (read client-side to avoid a Suspense boundary).
  useEffect(() => {
    if (mode !== 'register') return;
    const code = new URLSearchParams(window.location.search).get('ref');
    if (code) setRef(code);
  }, [mode]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      if (mode === 'login') {
        await api.login({ email, password });
      } else {
        await api.register({ email, password, name: name || undefined, locale, ref: ref ?? undefined });
      }
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) setError(t('errorInvalid'));
        else if (err.status === 409) setError(t('errorTaken'));
        else setError(t('errorGeneric'));
      } else {
        setError(t('errorGeneric'));
      }
      setPending(false);
    }
  }

  return (
    <FadeIn className={styles.card}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{mode === 'login' ? t('loginTitle') : t('registerTitle')}</h1>
        <p className={styles.lead}>{mode === 'login' ? t('loginLead') : t('registerLead')}</p>
      </div>

      {ref && <p className={styles.invite}>{t('invited')}</p>}

      <form onSubmit={onSubmit} className={styles.form} noValidate>
        {mode === 'register' && (
          <label className={styles.field}>
            <span className={styles.label}>{t('name')}</span>
            <input
              className="input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('namePlaceholder')}
              autoComplete="name"
            />
          </label>
        )}

        <label className={styles.field}>
          <span className={styles.label}>{t('email')}</span>
          <input
            className="input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('emailPlaceholder')}
            autoComplete="email"
          />
        </label>

        <label className={styles.field}>
          <span className={styles.label}>{t('password')}</span>
          <input
            className="input"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('passwordPlaceholder')}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>

        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}

        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={pending}>
          {pending ? t('loading') : mode === 'login' ? t('loginButton') : t('registerButton')}
        </button>
      </form>

      <div className={styles.divider}>
        <span>{t('orContinueWith')}</span>
      </div>

      <OAuthButtons />

      <p className={styles.switch}>
        {mode === 'login' ? (
          <Link href="/register">{t('noAccount')}</Link>
        ) : (
          <Link href="/login">{t('haveAccount')}</Link>
        )}
      </p>
    </FadeIn>
  );
}
