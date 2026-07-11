import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { HeroMock } from '@/components/landing/hero-mock';
import { PLATFORM_GLYPHS, CalendarIcon, LayersIcon, CodeIcon, SparkIcon, ArrowRightIcon } from '@/components/icons';
import styles from './page.module.css';

const PLATFORMS = [
  ['instagram', 'Instagram'],
  ['x', 'X'],
  ['linkedin', 'LinkedIn'],
  ['tiktok', 'TikTok'],
  ['youtube', 'YouTube'],
  ['facebook', 'Facebook'],
  ['threads', 'Threads'],
  ['bluesky', 'Bluesky'],
] as const;

const FEATURES = [
  ['schedule', CalendarIcon],
  ['channels', LayersIcon],
  ['api', CodeIcon],
  ['agents', SparkIcon],
] as const;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

async function JsonLd({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'landing' });
  const meta = await getTranslations({ locale, namespace: 'meta' });
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: 'Cadence', url: SITE_URL, description: meta('description') },
      {
        '@type': 'SoftwareApplication',
        name: 'Cadence',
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
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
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
    <>
      {/* Hero */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <span className="eyebrow">{t('hero.kicker')}</span>
            <h1 className={styles.title}>{t('hero.title')}</h1>
            <p className={styles.subtitle}>{t('hero.subtitle')}</p>
            <div className={styles.actions}>
              <Link href="/register" className="btn btn--primary btn--lg">
                {t('hero.ctaPrimary')}
                <ArrowRightIcon width={18} height={18} />
              </Link>
              <Link href="/login" className="btn btn--secondary btn--lg">
                {t('hero.ctaSecondary')}
              </Link>
            </div>
            <p className={styles.note}>{t('hero.note')}</p>
          </div>
          <div className={styles.heroVisual}>
            <HeroMock />
          </div>
        </div>
      </section>

      {/* Channels */}
      <section className={`container ${styles.section}`} aria-labelledby="channels-title">
        <div className={styles.sectionHead}>
          <h2 id="channels-title" className={styles.h2}>
            {t('channels.title')}
          </h2>
          <p className={styles.lead}>{t('channels.body')}</p>
        </div>
        <ul className={styles.channels}>
          {PLATFORMS.map(([id, name]) => {
            const Glyph = PLATFORM_GLYPHS[id];
            return (
              <li key={id} className={styles.channel}>
                <Glyph width={20} height={20} />
                <span>{name}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Features */}
      <section className={`container ${styles.section}`} aria-labelledby="features-title">
        <div className={styles.sectionHead}>
          <h2 id="features-title" className={styles.h2}>
            {t('features.title')}
          </h2>
          <p className={styles.lead}>{t('features.subtitle')}</p>
        </div>
        <div className={styles.cards}>
          {FEATURES.map(([key, Icon]) => (
            <article key={key} className={styles.card}>
              <span className={styles.cardIcon}>
                <Icon width={20} height={20} />
              </span>
              <h3 className={styles.cardTitle}>{t(`features.${key}.title`)}</h3>
              <p className={styles.cardBody}>{t(`features.${key}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className={`container ${styles.section}`} aria-labelledby="steps-title">
        <div className={styles.sectionHead}>
          <h2 id="steps-title" className={styles.h2}>
            {t('steps.title')}
          </h2>
        </div>
        <ol className={styles.steps}>
          {(['s1', 's2', 's3'] as const).map((s, i) => (
            <li key={s} className={styles.step}>
              <span className={styles.stepNum}>{i + 1}</span>
              <h3 className={styles.stepTitle}>{t(`steps.${s}.title`)}</h3>
              <p className={styles.cardBody}>{t(`steps.${s}.body`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQ */}
      <section className={`container ${styles.section}`} aria-labelledby="faq-title">
        <div className={styles.sectionHead}>
          <h2 id="faq-title" className={styles.h2}>
            {t('faq.title')}
          </h2>
        </div>
        <div className={styles.faq}>
          {faqKeys.map(([q, a]) => (
            <details key={q} className={styles.faqItem}>
              <summary className={styles.faqQ}>{t(q)}</summary>
              <p className={styles.faqA}>{t(a)}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className={`container ${styles.section}`}>
        <div className={styles.ctaBand}>
          <h2 className={styles.ctaTitle}>{t('cta.title')}</h2>
          <p className={styles.ctaBody}>{t('cta.body')}</p>
          <Link href="/register" className="btn btn--primary btn--lg">
            {t('cta.button')}
            <ArrowRightIcon width={18} height={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
