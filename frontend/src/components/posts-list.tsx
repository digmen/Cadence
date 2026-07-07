'use client';

import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { api, type PostStatus } from '@/lib/api';
import { PLATFORM_GLYPHS, ArrowRightIcon } from './icons';
import styles from './posts.module.css';

function StatusBadge({ status }: { status: PostStatus }) {
  const t = useTranslations('posts.status');
  return <span className={`${styles.status} ${styles[`s_${status}`]}`}>{t(status)}</span>;
}

export function PostsList() {
  const t = useTranslations('posts');
  const format = useFormatter();
  const posts = useQuery({ queryKey: ['posts'], queryFn: api.listPosts });

  if (!posts.data) return null;
  if (posts.data.length === 0) {
    return (
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('title')}</h2>
        <p className={styles.empty}>{t('empty')}</p>
      </div>
    );
  }

  return (
    <div className={styles.section}>
      <h2 className={styles.sectionTitle}>{t('title')}</h2>
      <ul className={styles.postList}>
        {posts.data.map((p) => (
          <li key={p.id} className={styles.post}>
            <div className={styles.postTop}>
              <p className={styles.postText}>{p.text}</p>
              <StatusBadge status={p.status} />
            </div>
            <div className={styles.postMeta}>
              {p.scheduledAt && p.status === 'scheduled' ? (
                <span>
                  {t('scheduledFor', {
                    time: format.dateTime(new Date(p.scheduledAt), { dateStyle: 'medium', timeStyle: 'short' }),
                  })}
                </span>
              ) : (
                <span>{format.dateTime(new Date(p.createdAt), { dateStyle: 'medium', timeStyle: 'short' })}</span>
              )}
            </div>
            <div className={styles.targets}>
              {p.targets.map((tg) => {
                const Glyph = PLATFORM_GLYPHS[tg.platform];
                return (
                  <span key={tg.id} className={styles.target}>
                    {Glyph ? <Glyph width={15} height={15} /> : null}
                    <StatusBadge status={tg.status} />
                    {tg.externalUrl && (
                      <a className={styles.viewLink} href={tg.externalUrl} target="_blank" rel="noreferrer">
                        {t('view')} <ArrowRightIcon width={13} height={13} />
                      </a>
                    )}
                    {tg.error && <span className={styles.targetError}>{tg.error}</span>}
                  </span>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
