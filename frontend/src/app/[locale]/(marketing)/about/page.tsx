import { useTranslations } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Reveal } from '@/components/motion';
import { ArrowRightIcon } from '@/components/icons';
import styles from './about.module.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

async function AboutJsonLd({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: 'about' });
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: 'Cadence', url: SITE_URL, description: t('lead') },
      { '@type': 'Person', name: 'Digmen', url: 'https://github.com/digmen', jobTitle: 'Full-stack developer' },
    ],
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />;
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <AboutJsonLd locale={locale} />
      <AboutContent />
    </>
  );
}

function AboutContent() {
  const t = useTranslations('about');
  const tl = useTranslations('landing.about');
  return (
    <div className={`container ${styles.wrap}`}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.lead}>{t('lead')}</p>
      </header>

      <Reveal>
        <section className={styles.section}>
          <h2 className={styles.h2}>{t('storyTitle')}</h2>
          <p className={styles.p}>{t('story1')}</p>
          <p className={styles.p}>{t('story2')}</p>
        </section>
      </Reveal>

      <Reveal>
        <section className={styles.section}>
          <h2 className={styles.h2}>{t('valuesTitle')}</h2>
          <div className={styles.values}>
            {(['p1', 'p2', 'p3'] as const).map((p) => (
              <article key={p} className={styles.value}>
                <h3 className={styles.valueTitle}>{tl(`${p}.title`)}</h3>
                <p className={styles.p}>{tl(`${p}.body`)}</p>
              </article>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section className={styles.author}>
          <div>
            <h2 className={styles.h2}>{t('authorTitle')}</h2>
            <p className={styles.p}>{t('authorBody')}</p>
          </div>
          <a
            className="btn btn--secondary"
            href="https://github.com/digmen"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('authorCta')} <ArrowRightIcon width={15} height={15} />
          </a>
        </section>
      </Reveal>

      <Reveal>
        <section className={styles.section}>
          <h2 className={styles.h2}>{t('contactTitle')}</h2>
          <p className={styles.p}>{t('contactBody')}</p>
        </section>
      </Reveal>
    </div>
  );
}
