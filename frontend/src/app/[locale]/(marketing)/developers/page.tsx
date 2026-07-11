import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Reveal } from '@/components/motion';
import { CodeBlock } from '@/components/code-block';
import styles from './developers.module.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

const SAMPLES = {
  auth: `# Sign in once — cookies authenticate every later call
curl -c jar.txt -X POST ${'$'}CADENCE/auth/login \\
  -H "content-type: application/json" \\
  -d '{"email":"you@example.com","password":"••••••••"}'`,
  post: `# Publish to every connected account right now
curl -b jar.txt -X POST ${'$'}CADENCE/posts \\
  -H "content-type: application/json" \\
  -d '{
    "text": "Shipped a new feature 🎉",
    "connectionIds": ["<connection-id>"],
    "publishNow": true
  }'

# …or schedule it instead of publishNow:
#   "scheduledAt": "2026-08-01T09:00:00Z"`,
  media: `# 1) upload the image (≤976 KB: JPEG/PNG/WebP/GIF)
curl -b jar.txt -X POST ${'$'}CADENCE/posts/media \\
  -F "file=@photo.jpg"          # → { "id": "<media-id>", … }

# 2) reference it when creating the post
#   "mediaIds": ["<media-id>"]`,
  search: `# Body-carrying HTTP QUERY method
curl -b jar.txt -X QUERY ${'$'}CADENCE/search \\
  -H "content-type: application/json" \\
  -d '{"q":"insta","limit":5}'`,
} as const;

async function DevJsonLd({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'devbook' });
  const graph = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: t('title'),
    description: t('lead'),
    url: `${SITE_URL}/${locale}/developers`,
    author: { '@type': 'Person', name: 'Digmen', url: 'https://github.com/digmen' },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

export default async function DevelopersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <DevJsonLd locale={locale} />
      <DevContent />
    </>
  );
}

function DevContent() {
  const t = useTranslations('devbook');
  const sections = [
    { key: 'auth', code: SAMPLES.auth },
    { key: 'post', code: SAMPLES.post },
    { key: 'media', code: SAMPLES.media },
    { key: 'search', code: SAMPLES.search },
  ] as const;

  return (
    <div className={`container ${styles.wrap}`}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.lead}>{t('lead')}</p>
        <p className={styles.baseNote}>{t('baseNote')}</p>
      </header>

      {sections.map(({ key, code }) => (
        <Reveal key={key}>
          <section className={styles.section}>
            <h2 className={styles.h2}>{t(`${key}Title`)}</h2>
            <p className={styles.p}>{t(`${key}Body`)}</p>
            <CodeBlock code={code} />
          </section>
        </Reveal>
      ))}

      <Reveal>
        <section className={styles.section}>
          <h2 className={styles.h2}>{t('grpcTitle')}</h2>
          <p className={styles.p}>{t('grpcBody')}</p>
        </section>
      </Reveal>
    </div>
  );
}
