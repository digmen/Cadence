import { setRequestLocale } from 'next-intl/server';
import { PlatformDetail } from '@/components/app/platform-detail';

export default async function PlatformPage({
  params,
}: {
  params: Promise<{ locale: string; platform: string }>;
}) {
  const { locale, platform } = await params;
  setRequestLocale(locale);
  return <PlatformDetail platformId={platform} />;
}
