import { useTranslations } from 'next-intl';
import styles from './legal-doc.module.css';

type Section = { h: string; b: string };

/** Renders a Privacy/Terms document from the `legal.<doc>` message namespace. */
export function LegalDoc({ doc }: { doc: 'privacy' | 'terms' }) {
  const t = useTranslations(`legal.${doc}`);
  const sections = t.raw('sections') as Section[];
  return (
    <article className={`container ${styles.wrap}`}>
      <header className={styles.head}>
        <h1 className={styles.title}>{t('title')}</h1>
        <p className={styles.updated}>{t('updated')}</p>
        <p className={styles.intro}>{t('intro')}</p>
      </header>
      <div className={styles.body}>
        {sections.map((s, i) => (
          <section key={i} className={styles.section}>
            <h2 className={styles.h2}>{s.h}</h2>
            <p className={styles.p}>{s.b}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
