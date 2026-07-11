import { setRequestLocale } from 'next-intl/server';
import { ReferralsPanel } from '@/components/app/referrals-panel';

export default async function ReferralsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ReferralsPanel />;
}
