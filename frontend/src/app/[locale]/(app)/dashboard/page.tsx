import { setRequestLocale } from 'next-intl/server';
import { DashboardClient } from '@/components/dashboard-client';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="container">
      <DashboardClient />
    </div>
  );
}
