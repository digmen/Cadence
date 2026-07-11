import { z } from 'zod';

/** Coerce common truthy/falsy strings to boolean. */
const boolish = z
  .union([z.boolean(), z.string()])
  .transform((v) => (typeof v === 'boolean' ? v : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase())));

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default('0.0.0.0'),
  API_BASE_URL: z.string().url().default('https://localhost:4000'),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),

  TLS_ENABLED: boolish.default(true),
  TLS_KEY_PATH: z.string().default('./certs/key.pem'),
  TLS_CERT_PATH: z.string().default('./certs/cert.pem'),

  GRPC_URL: z.string().default('0.0.0.0:50051'),

  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),

  JWT_ACCESS_SECRET: z.string().min(8),
  JWT_REFRESH_SECRET: z.string().min(8),
  JWT_ACCESS_TTL: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL: z.coerce.number().int().positive().default(1209600),
  COOKIE_DOMAIN: z.string().default('localhost'),

  // 32-byte key encoded as 64 hex chars.
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, 'ENCRYPTION_KEY must be 64 hex chars (32 bytes)'),

  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GITHUB_CLIENT_ID: z.string().optional().default(''),
  GITHUB_CLIENT_SECRET: z.string().optional().default(''),
  FACEBOOK_CLIENT_ID: z.string().optional().default(''),
  FACEBOOK_CLIENT_SECRET: z.string().optional().default(''),

  // Where uploaded post media (images) are stored on disk.
  MEDIA_DIR: z.string().default('./uploads'),

  // Base URL the platform OAuth callbacks redirect back to (this API).
  OAUTH_REDIRECT_BASE: z.string().default('http://localhost:4000'),

  // Social publishing connectors (per platform). Blank = platform stays demo until keys are added.
  X_CLIENT_ID: z.string().optional().default(''),
  X_CLIENT_SECRET: z.string().optional().default(''),
  LINKEDIN_CLIENT_ID: z.string().optional().default(''),
  LINKEDIN_CLIENT_SECRET: z.string().optional().default(''),
  TIKTOK_CLIENT_ID: z.string().optional().default(''),
  TIKTOK_CLIENT_SECRET: z.string().optional().default(''),
  YOUTUBE_CLIENT_ID: z.string().optional().default(''),
  YOUTUBE_CLIENT_SECRET: z.string().optional().default(''),
  // Meta app powers Facebook, Instagram and Threads connectors.
  META_APP_ID: z.string().optional().default(''),
  META_APP_SECRET: z.string().optional().default(''),
}).superRefine((env, ctx) => {
  // In production, refuse to boot with the insecure development defaults or weak secrets. These
  // are fine for local dev but catastrophic if shipped, so fail fast with a clear message.
  if (env.NODE_ENV !== 'production') return;

  const devSecrets = new Set(['dev-access-secret-change-me', 'dev-refresh-secret-change-me']);
  const weak = (v: string) => v.length < 32 || devSecrets.has(v);
  if (weak(env.JWT_ACCESS_SECRET)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['JWT_ACCESS_SECRET'],
      message: 'JWT_ACCESS_SECRET must be ≥32 chars and not a dev default in production.' });
  }
  if (weak(env.JWT_REFRESH_SECRET)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['JWT_REFRESH_SECRET'],
      message: 'JWT_REFRESH_SECRET must be ≥32 chars and not a dev default in production.' });
  }
  if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['JWT_REFRESH_SECRET'],
      message: 'JWT access and refresh secrets must differ.' });
  }
  if (/^0{64}$/.test(env.ENCRYPTION_KEY)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['ENCRYPTION_KEY'],
      message: 'ENCRYPTION_KEY must not be the all-zero dev default in production.' });
  }
});

export type Env = z.infer<typeof envSchema>;

/** Used by @nestjs/config `validate`. Throws a readable error on invalid env. */
export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}
