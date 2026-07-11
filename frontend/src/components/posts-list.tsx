'use client';

import { useQuery } from '@tanstack/react-query';
import { useFormatter, useTranslations } from 'next-intl';
import { api, type PostStatus } from '@/lib/api';
import { StaggerUl, StaggerLi } from './motion';
import { useAppShell } from './app/app-shell';
import { PLATFORM_GLYPHS, ArrowRightIcon, CalendarIcon, CheckIcon, PlusIcon } from './icons';
import styles from './posts.module.css';

function StatusBadge({ status }: { status: PostStatus }) {
  const t = useTranslations('posts.status');
  const withCheck = status === 'published' || status === 'scheduled';
  return (
    <span className={`${styles.status} ${styles[`s_${status}`]}`}>
      {withCheck && <CheckIcon width={12} height={12} />}
      {t(status)}
    </span>
  );
}

/** The publishing queue — one window-style board of rows, mirroring the landing mock. */
export function PostsList() {
  const t = useTranslations('posts');
  const format = useFormatter();
  const { openCompose } = useAppShell();
  const posts = useQuery({ queryKey: ['posts'], queryFn: api.listPosts });

  // Skeleton board while loading — the page never flashes empty.
  if (!posts.data) {
    return (
      <div className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>{t('title')}</h2>
        </div>
        <div className={styles.postList} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`skeleton ${styles.skelRow}`} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{t('title')}</h2>
      </div>

      {posts.data.length === 0 ? (
        <div className={styles.emptyLead}>
          <p className={styles.empty}>{t('empty')}</p>
          <button type="button" className="btn btn--primary btn--lg" onClick={openCompose}>
            <PlusIcon width={17} height={17} />
            <span>{t('emptyCta')}</span>
          </button>
        </div>
      ) : (
        <StaggerUl className={styles.postList}>
          {posts.data.map((p) => {
            const firstPlatform = p.targets[0]?.platform;
            const Avatar = (firstPlatform && PLATFORM_GLYPHS[firstPlatform]) || CalendarIcon;
            const view = p.targets.find((tg) => tg.externalUrl)?.externalUrl;
            const error = p.targets.find((tg) => tg.error)?.error;
            return (
              <StaggerLi key={p.id} className={styles.post}>
                <span className={styles.avatar} aria-hidden="true">
                  <Avatar width={18} height={18} />
                </span>
                <div className={styles.postBody}>
                  <p className={styles.postText}>{p.text}</p>
                  <span className={styles.postTime}>
                    {p.scheduledAt && p.status === 'scheduled'
                      ? t('scheduledFor', {
                          time: format.dateTime(new Date(p.scheduledAt), {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          }),
                        })
                      : format.dateTime(new Date(p.createdAt), { dateStyle: 'medium', timeStyle: 'short' })}
                    {p.targets.length > 1 && (
                      <span className={styles.targetGlyphs}>
                        {p.targets.map((tg) => {
                          const Glyph = PLATFORM_GLYPHS[tg.platform];
                          return Glyph ? <Glyph key={tg.id} width={13} height={13} /> : null;
                        })}
                      </span>
                    )}
                    {error && <span className={styles.targetError}>{error}</span>}
                  </span>
                </div>
                <span className={styles.postEnd}>
                  {view && (
                    <a className={styles.viewLink} href={view} target="_blank" rel="noreferrer">
                      {t('view')} <ArrowRightIcon width={13} height={13} />
                    </a>
                  )}
                  <StatusBadge status={p.status} />
                </span>
              </StaggerLi>
            );
          })}
        </StaggerUl>
      )}
    </div>
  );
}
