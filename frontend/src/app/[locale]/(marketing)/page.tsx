import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { HeroMock } from '@/components/landing/hero-mock';
import { FanoutDemo } from '@/components/landing/fanout-demo';
import { Accordion } from '@/components/accordion';
import { Reveal, FadeIn } from '@/components/motion';
import { PLATFORM_GLYPHS, CalendarIcon, LayersIcon, CodeIcon, SparkIcon, ArrowRightIcon } from '@/components/icons';
import styles from './page.module.css';

const ABOUT_POINTS = ['p1', 'p2', 'p3'] as const;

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
            <FadeIn>
              <span className="eyebrow">{t('hero.kicker')}</span>
            </FadeIn>
            <FadeIn delay={0.08}>
              <h1 className={styles.title}>{t('hero.title')}</h1>
            </FadeIn>
            <FadeIn delay={0.16}>
              <p className={styles.subtitle}>{t('hero.subtitle')}</p>
            </FadeIn>
            <FadeIn delay={0.24}>
              <div className={styles.actions}>
                <Link href="/register" className="btn btn--primary btn--lg">
                  {t('hero.ctaPrimary')}
                  <ArrowRightIcon width={18} height={18} />
                </Link>
                <Link href="/login" className="btn btn--secondary btn--lg">
                  {t('hero.ctaSecondary')}
                </Link>
              </div>
            </FadeIn>
            <FadeIn delay={0.32}>
              <div className={styles.trust}>
                <span className={styles.trustGlyphs} aria-hidden="true">
                  {PLATFORMS.map(([id]) => {
                    const Glyph = PLATFORM_GLYPHS[id];
                    return <Glyph key={id} width={15} height={15} />;
                  })}
                </span>
                <span className={styles.note}>{t('hero.note')}</span>
              </div>
            </FadeIn>
          </div>
          <FadeIn className={styles.heroVisual} delay={0.15}>
            <HeroMock />
          </FadeIn>
        </div>
      </section>

      {/* Outcomes — what you actually get */}
      <Reveal>
        <section className={`container ${styles.section}`} aria-labelledby="outcomes-title">
          <div className={styles.sectionHead}>
            <h2 id="outcomes-title" className={styles.h2}>
              {t('outcomes.title')}
            </h2>
          </div>
          <div className={styles.outcomes}>
            {(['o1', 'o2', 'o3'] as const).map((o) => (
              <article key={o} className={styles.outcome}>
                <span className={styles.outcomeNum}>{t(`outcomes.${o}.num`)}</span>
                <h3 className={styles.cardTitle}>{t(`outcomes.${o}.title`)}</h3>
                <p className={styles.cardBody}>{t(`outcomes.${o}.body`)}</p>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      {/* Fan-out — one post, every network */}
      <Reveal>
        <section className={`container ${styles.section}`} aria-labelledby="fanout-title">
          <div className={styles.sectionHead}>
            <h2 id="fanout-title" className={styles.h2}>
              {t('fanout.title')}
            </h2>
            <p className={styles.lead}>{t('fanout.body')}</p>
          </div>
          <FanoutDemo />
        </section>
      </Reveal>

      {/* Features */}
      <Reveal>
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
      </Reveal>

      {/* Steps */}
      <Reveal>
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
      </Reveal>

      {/* About */}
      <Reveal>
        <section className={`container ${styles.section}`} aria-labelledby="about-title">
          <div className={styles.sectionHead}>
            <h2 id="about-title" className={styles.h2}>
              {t('about.title')}
            </h2>
            <p className={styles.lead}>{t('about.lead')}</p>
          </div>
          <div className={styles.cards}>
            {ABOUT_POINTS.map((p) => (
              <article key={p} className={styles.card}>
                <h3 className={styles.cardTitle}>{t(`about.${p}.title`)}</h3>
                <p className={styles.cardBody}>{t(`about.${p}.body`)}</p>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      {/* FAQ */}
      <section className={`container ${styles.section}`} aria-labelledby="faq-title">
        <div className={styles.sectionHead}>
          <h2 id="faq-title" className={styles.h2}>
            {t('faq.title')}
          </h2>
        </div>
        <Accordion items={faqKeys.map(([q, a]) => ({ q: t(q), a: t(a) }))} />
      </section>

      {/* Pricing teaser */}
      <Reveal>
        <section className={`container ${styles.section}`} aria-labelledby="pricing-teaser-title">
          <div className={styles.pricingTeaser}>
            <div>
              <h2 id="pricing-teaser-title" className={styles.h2}>
                {t('pricingTeaser.title')}
              </h2>
              <p className={styles.lead}>{t('pricingTeaser.body')}</p>
            </div>
            <Link href="/pricing" className="btn btn--secondary btn--lg">
              {t('pricingTeaser.cta')}
              <ArrowRightIcon width={18} height={18} />
            </Link>
          </div>
        </section>
      </Reveal>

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
