import { setRequestLocale } from 'next-intl/server';
import { AuthForm } from '@/components/auth-form';

export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <div className="container">
      <AuthForm mode="register" />
    </div>
  );
}
