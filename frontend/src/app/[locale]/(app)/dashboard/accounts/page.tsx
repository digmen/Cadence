import { setRequestLocale } from 'next-intl/server';
import { AccountsPanel } from '@/components/app/accounts-panel';

export default async function AccountsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AccountsPanel />;
}
