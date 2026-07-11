'use client';

import { PostsList } from '../posts-list';
import styles from './section.module.css';

// The page title ("Обзор") already lives in the top bar and the "New post" action is in the
// sidebar, so we don't repeat them here — the Overview page is just the recent-posts list.
export function Overview() {
  return (
    <div className={styles.wrap}>
      <PostsList />
    </div>
  );
}
