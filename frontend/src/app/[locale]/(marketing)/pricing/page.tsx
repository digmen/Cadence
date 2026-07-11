import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { CheckIcon } from '@/components/icons';
import styles from './pricing.module.css';

type TierKey = 'free' | 'monthly' | 'quarterly' | 'annual';
const TIERS: { key: TierKey; badge?: 'mostPopular' | 'bestValue'; featured?: boolean }[] = [
  { key: 'free' },
  { key: 'monthly', badge: 'mostPopular' },
  { key: 'quarterly' },
  { key: 'annual', badge: 'bestValue', featured: true },
];

export default async function PricingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PricingContent />;
}

function PricingContent() {
  const t = useTranslations('pricing');
  const features = t.raw('features') as string[];

  return (
    <section className={`container ${styles.wrap}`}>
      <div className={styles.head}>
        <span className="eyebrow">{t('badge')}</span>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.subtitle}>{t('subtitle')}</p>
      </div>

      <div className={styles.grid}>
        {TIERS.map(({ key, badge, featured }) => (
          <div key={key} className={`${styles.tier} ${featured ? styles.tierFeatured : ''}`}>
            {badge && <span className={styles.badge}>{t(badge)}</span>}
            <h2 className={styles.tierName}>{t(`${key}.name`)}</h2>
            <p className={styles.price}>
              <span className={styles.amount}>{t(`${key}.price`)}</span>
              <span className={styles.period}>{t(`${key}.period`)}</span>
            </p>
            {hasNote(key) && <p className={styles.note}>{t(`${key}.note`)}</p>}
            <p className={styles.tagline}>{t(`${key}.tagline`)}</p>
            <Link
              href="/register"
              className={`btn ${featured ? 'btn--primary' : 'btn--secondary'} btn--block btn--lg`}
            >
              {t(`${key}.cta`)}
            </Link>
          </div>
        ))}
      </div>

      <div className={styles.perks}>
        <h2 className={styles.perksTitle}>{t('perksTitle')}</h2>
        <ul className={styles.perksList}>
          {features.map((f) => (
            <li key={f} className={styles.perk}>
              <CheckIcon width={18} height={18} className={styles.check} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
        <p className={styles.footnote}>{t('footnote')}</p>
      </div>
    </section>
  );
}

/** Only the discounted plans carry a per-month "save X%" note. */
function hasNote(key: TierKey): boolean {
  return key === 'quarterly' || key === 'annual';
}
