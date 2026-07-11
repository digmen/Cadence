import { setRequestLocale } from 'next-intl/server';
import { AnalyticsPanel } from '@/components/app/analytics-panel';

export default async function AnalyticsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AnalyticsPanel />;
}
