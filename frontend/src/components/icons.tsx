import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Stroke-based UI icon base (inherits currentColor). */
function Ui({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const SearchIcon = (p: IconProps) => (
  <Ui {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Ui>
);

export const CheckIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Ui>
);

export const PlusIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M12 5v14M5 12h14" />
  </Ui>
);

export const GiftIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M20 12v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-8" />
    <path d="M2 7h20v5H2zM12 22V7" />
    <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
  </Ui>
);

export const CopyIcon = (p: IconProps) => (
  <Ui {...p}>
    <rect x="9" y="9" width="12" height="12" rx="2" />
    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
  </Ui>
);

export const CloseIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Ui>
);

export const ArrowRightIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Ui>
);

export const SunIcon = (p: IconProps) => (
  <Ui {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Ui>
);

export const MoonIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
  </Ui>
);

export const CalendarIcon = (p: IconProps) => (
  <Ui {...p}>
    <rect x="3" y="4.5" width="18" height="16" rx="2.5" />
    <path d="M3 9h18M8 3v3M16 3v3" />
  </Ui>
);

export const BoltIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
  </Ui>
);

export const CodeIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13 5l-2 14" />
  </Ui>
);

export const SparkIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M12 3v6M12 15v6M3 12h6M15 12h6M6.5 6.5l3 3M14.5 14.5l3 3M17.5 6.5l-3 3M9.5 14.5l-3 3" />
  </Ui>
);

export const LayersIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="m12 3 9 5-9 5-9-5 9-5ZM3 13l9 5 9-5" />
  </Ui>
);

export const HomeIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1v-9.5Z" />
  </Ui>
);

export const SettingsIcon = (p: IconProps) => (
  <Ui {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
  </Ui>
);

export const LogOutIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 8l-4 4 4 4M6 12h11" />
  </Ui>
);

export const ChevronDownIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="m6 9 6 6 6-6" />
  </Ui>
);

export const MenuIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </Ui>
);

export const HeartIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M12 20s-7-4.35-9.5-8.5C1 8.5 2.5 5.5 5.5 5.5c1.9 0 3.2 1.1 4 2.2.8-1.1 2.1-2.2 4-2.2 3 0 4.5 3 3 6C19 15.65 12 20 12 20Z" />
  </Ui>
);

export const RepostIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M4 9V7a2 2 0 0 1 2-2h10m-2-2 2 2-2 2M20 15v2a2 2 0 0 1-2 2H8m2 2-2-2 2-2" />
  </Ui>
);

export const ReplyIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z" />
  </Ui>
);

export const RefreshIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v5h-5" />
  </Ui>
);

export const ChartIcon = (p: IconProps) => (
  <Ui {...p}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Ui>
);

/* ── Platform glyphs (filled, monochrome) ── */

function Glyph({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" {...props}>
      {children}
    </svg>
  );
}

export const InstagramGlyph = (p: IconProps) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={1.9} aria-hidden="true" {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

export const XGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M17.5 3h3l-6.6 7.6L21.7 21h-6l-4.3-5.7L6.4 21H3.3l7.1-8.1L2.6 3h6.2l3.9 5.2L17.5 3Zm-1.1 16h1.7L7.7 4.8H5.9L16.4 19Z" />
  </Glyph>
);

export const LinkedInGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M4.98 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.4c0-1.3-.02-2.96-1.8-2.96-1.8 0-2.08 1.4-2.08 2.86V21H9V9Z" />
  </Glyph>
);

export const TikTokGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M16.5 3c.4 2 1.6 3.5 3.5 3.9v3c-1.4 0-2.7-.4-3.8-1.2v5.6a5.8 5.8 0 1 1-5.8-5.8c.3 0 .6 0 .9.06v3.1a2.8 2.8 0 1 0 2 2.7V3h3.2Z" />
  </Glyph>
);

export const YouTubeGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M22 8.2c-.2-1.5-.9-2.3-2.4-2.5C17.6 5.4 12 5.4 12 5.4s-5.6 0-7.6.3C2.9 5.9 2.2 6.7 2 8.2 1.8 9.7 1.8 12 1.8 12s0 2.3.2 3.8c.2 1.5.9 2.3 2.4 2.5 2 .3 7.6.3 7.6.3s5.6 0 7.6-.3c1.5-.2 2.2-1 2.4-2.5.2-1.5.2-3.8.2-3.8s0-2.3-.2-3.8ZM10 15V9l5.2 3L10 15Z" />
  </Glyph>
);

export const FacebookGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
  </Glyph>
);

export const ThreadsGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M12.2 2C6.9 2 3.5 5.4 3.5 12s3.4 10 8.7 10c4.6 0 7.3-2.7 7.9-6.2.3-1.9-.3-3.6-1.6-4.7-.9-.8-2.1-1.3-3.5-1.4-.1-1-.6-2-2.1-2-1.1 0-2 .7-2.2 1.9-.9.2-1.7.6-2.2 1.2l1.4 1.2c.4-.5 1-.8 1.8-.8h.1c.9 0 1.4.4 1.6 1.1-2.3.2-4 1.5-4 3.6 0 1.8 1.4 3 3.3 3 2.2 0 3.6-1.5 3.9-3.9.7.5 1 1.3.9 2.3-.4 2.4-2.3 3.9-5.4 3.9-3.9 0-6.4-2.7-6.4-7.9S8.3 4.1 12.2 4.1c3 0 5 1.2 6 3.4l1.9-.8C18.8 3.7 16.1 2 12.2 2Zm-.3 12.1c.9 0 1.5-.4 1.8-1.2-.5-.1-1-.2-1.5-.2-1 0-1.6.4-1.6 1 0 .3.3.6.9.6l.4-.2Z" />
  </Glyph>
);

export const BlueskyGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M6 4c2 1.5 4.2 4.5 6 7.2 1.8-2.7 4-5.7 6-7.2 1.4-1 3.5-1.4 3.5 1.6 0 .9-.6 5.1-1 5.8-.6 1.2-2 1.6-3.4 1.4 2.3.4 2.9 1.7 1.6 3-2.4 2.5-3.5-1-3.8-1.9l-.1-.3c-.3-.8-.5-.8-.8 0l-.1.3c-.3.9-1.4 4.4-3.8 1.9-1.3-1.3-.7-2.6 1.6-3-1.4.2-2.8-.2-3.4-1.4-.4-.7-1-4.9-1-5.8C3.5 2.6 5.6 3 6 4Z" />
  </Glyph>
);

export const PLATFORM_GLYPHS: Record<string, (p: IconProps) => React.ReactElement> = {
  instagram: InstagramGlyph,
  x: XGlyph,
  linkedin: LinkedInGlyph,
  tiktok: TikTokGlyph,
  youtube: YouTubeGlyph,
  facebook: FacebookGlyph,
  threads: ThreadsGlyph,
  bluesky: BlueskyGlyph,
};

/* Brand marks for OAuth providers */
export const GoogleGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M12 11v2.9h4.1c-.2 1-1.4 3-4.1 3a4.6 4.6 0 0 1 0-9.2c1.3 0 2.2.6 2.7 1l1.9-1.8A7.3 7.3 0 0 0 12 4.9 7.1 7.1 0 1 0 19 12c0-.5 0-.8-.1-1H12Z" />
  </Glyph>
);
export const GithubGlyph = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .8.1-.6.3-1.1.6-1.4-2.2-.2-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.3.1 2.6.6.7 1 1.6 1 2.7 0 3.9-2.4 4.8-4.6 5 .3.3.6.9.6 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2Z" />
  </Glyph>
);
