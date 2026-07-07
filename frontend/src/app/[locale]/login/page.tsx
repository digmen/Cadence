import { setRequestLocale } from 'next-intl/server';
import { AuthForm } from '@/components/auth-form';
import { AuthLayout } from '@/components/auth-layout';

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <AuthLayout>
      <AuthForm mode="login" />
    </AuthLayout>
  );
}
