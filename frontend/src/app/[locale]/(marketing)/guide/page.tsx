import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Reveal } from '@/components/motion';
import { Accordion } from '@/components/accordion';
import { ArrowRightIcon } from '@/components/icons';
import styles from './guide.module.css';

const STEPS = ['s1', 's2', 's3', 's4'] as const;
const FAQ = ['1', '2', '3', '4', '5', '6'] as const;

/** HowTo + FAQPage structured data so AI answer engines and search can lift the how/why cleanly. */
async function GuideJsonLd({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'guide' });
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'HowTo',
        name: t('title'),
        description: t('intro'),
        step: STEPS.map((s, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          name: t(`steps.${s}.title`),
          text: t(`steps.${s}.body`),
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map((n) => ({
          '@type': 'Question',
          name: t(`faq.q${n}`),
          acceptedAnswer: { '@type': 'Answer', text: t(`faq.a${n}`) },
        })),
      },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

export default async function GuidePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <GuideJsonLd locale={locale} />
      <GuideContent />
    </>
  );
}

function GuideContent() {
  const t = useTranslations('guide');
  return (
    <div className={`container ${styles.wrap}`}>
      <header className={styles.head}>
        <span className="eyebrow">{t('kicker')}</span>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.intro}>{t('intro')}</p>
        <Link href="/register" className="btn btn--primary btn--lg">
          {t('ctaButton')}
          <ArrowRightIcon width={18} height={18} />
        </Link>
      </header>

      <Reveal>
        <section className={styles.section}>
          <h2 className={styles.h2}>{t('stepsTitle')}</h2>
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s} className={styles.step}>
                <span className={styles.stepNum}>{i + 1}</span>
                <h3 className={styles.stepTitle}>{t(`steps.${s}.title`)}</h3>
                <p className={styles.stepBody}>{t(`steps.${s}.body`)}</p>
              </li>
            ))}
          </ol>
        </section>
      </Reveal>

      <Reveal>
        <section className={styles.section}>
          <h2 className={styles.h2}>{t('faqTitle')}</h2>
          <Accordion items={FAQ.map((n) => ({ q: t(`faq.q${n}`), a: t(`faq.a${n}`) }))} />
        </section>
      </Reveal>

      <section className={styles.ctaBand}>
        <h2 className={styles.ctaTitle}>{t('ctaTitle')}</h2>
        <p className={styles.ctaBody}>{t('ctaBody')}</p>
        <Link href="/register" className="btn btn--primary btn--lg">
          {t('ctaButton')}
          <ArrowRightIcon width={18} height={18} />
        </Link>
      </section>
    </div>
  );
}
