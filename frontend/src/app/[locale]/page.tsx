import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import styles from './page.module.css';

const PLATFORMS = [
  'Instagram',
  'X',
  'LinkedIn',
  'TikTok',
  'YouTube',
  'Facebook',
  'Threads',
  'Bluesky',
];

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

/** Machine-readable structured data for SEO / AI answer engines. */
async function JsonLd({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'landing' });
  const meta = await getTranslations({ locale, namespace: 'meta' });
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        name: 'PostPost',
        url: SITE_URL,
        description: meta('description'),
      },
      {
        '@type': 'SoftwareApplication',
        name: 'PostPost',
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: meta('description'),
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          ['faq.q1', 'faq.a1'],
          ['faq.q2', 'faq.a2'],
          ['faq.q3', 'faq.a3'],
        ].map(([q, a]) => ({
          '@type': 'Question',
          name: t(q),
          acceptedAnswer: { '@type': 'Answer', text: t(a) },
        })),
      },
    ],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}

export default async function LandingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <JsonLd locale={locale} />
      <Sections />
    </>
  );
}

function Sections() {
  const t = useTranslations('landing');
  const faqKeys = [
    ['faq.q1', 'faq.a1'],
    ['faq.q2', 'faq.a2'],
    ['faq.q3', 'faq.a3'],
  ] as const;

  return (
    <div className="container">
      {/* Hero */}
      <section className={styles.hero} aria-labelledby="hero-title">
        <p className={styles.kicker}>{t('hero.kicker')}</p>
        <h1 id="hero-title" className={styles.title}>
          {t('hero.title')}
        </h1>
        <p className={styles.subtitle}>{t('hero.subtitle')}</p>
        <div className={styles.actions}>
          <Link href="/register" className="btn btn--primary">
            {t('hero.ctaPrimary')}
          </Link>
          <Link href="/login" className="btn btn--ghost">
            {t('hero.ctaSecondary')}
          </Link>
        </div>
      </section>

      {/* Channels */}
      <section className={styles.section} aria-labelledby="channels-title">
        <h2 id="channels-title" className={styles.h2}>
          {t('channels.title')}
        </h2>
        <p className={styles.lead}>{t('channels.body')}</p>
        <ul className={styles.channels}>
          {PLATFORMS.map((name) => (
            <li key={name} className={styles.channel}>
              {name}
            </li>
          ))}
        </ul>
      </section>

      {/* Workflows */}
      <section className={styles.section} aria-labelledby="workflows-title">
        <h2 id="workflows-title" className={styles.h2}>
          {t('workflows.title')}
        </h2>
        <p className={styles.lead}>{t('workflows.body')}</p>
        <div className={styles.cards}>
          {(['item1', 'item2', 'item3'] as const).map((k) => (
            <article key={k} className={styles.card}>
              <h3 className={styles.cardTitle}>{t(`workflows.${k}Title`)}</h3>
              <p className={styles.cardBody}>{t(`workflows.${k}Body`)}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className={styles.section} aria-labelledby="faq-title">
        <h2 id="faq-title" className={styles.h2}>
          {t('faq.title')}
        </h2>
        <dl className={styles.faq}>
          {faqKeys.map(([q, a]) => (
            <div key={q} className={styles.faqItem}>
              <dt className={styles.faqQ}>{t(q)}</dt>
              <dd className={styles.faqA}>{t(a)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
