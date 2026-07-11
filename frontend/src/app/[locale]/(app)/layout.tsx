import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { AppShell } from '@/components/app/app-shell';

/**
 * Authenticated app shell (CRM). Fast server-side gate: if no auth cookies are present the user
 * is definitely logged out — bounce to /login before rendering. The real guard is the client
 * `me()` check inside AppShell (handles expired/invalid tokens).
 */
export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const store = await cookies();
  if (!store.get('pp_access') && !store.get('pp_refresh')) {
    redirect(`/${locale}/login`);
  }

  return <AppShell>{children}</AppShell>;
}
