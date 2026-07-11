import { setRequestLocale } from 'next-intl/server';
import { Overview } from '@/components/app/overview';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <Overview />;
}
