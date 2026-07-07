import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { BrandLockup } from './brand-mark';
import { PLATFORM_GLYPHS } from './icons';
import styles from './auth-layout.module.css';

const PANEL_PLATFORMS = ['instagram', 'x', 'linkedin', 'tiktok', 'youtube', 'bluesky'] as const;

export function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('auth');
  return (
    <div className={styles.split}>
      <div className={styles.formSide}>
        <div className={styles.formWrap}>{children}</div>
      </div>
      <aside className={styles.panel} aria-hidden="true">
        <div className={styles.panelInner}>
          <BrandLockup className={styles.panelBrand} />
          <p className={styles.panelTitle}>{t('panelTitle')}</p>
          <p className={styles.panelBody}>{t('panelBody')}</p>
          <div className={styles.panelGlyphs}>
            {PANEL_PLATFORMS.map((id) => {
              const Glyph = PLATFORM_GLYPHS[id];
              return (
                <span key={id} className={styles.panelGlyph}>
                  <Glyph width={20} height={20} />
                </span>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
