'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CheckIcon, CopyIcon } from './icons';
import styles from './code-block.module.css';

/** Dark, copyable code sample for the Devbook. Code itself is never translated. */
export function CodeBlock({ code }: { code: string }) {
  const t = useTranslations('devbook');
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <div className={styles.block}>
      <button type="button" className={styles.copy} onClick={copy} aria-label={t('copy')}>
        {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
      </button>
      <pre className={styles.pre}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
