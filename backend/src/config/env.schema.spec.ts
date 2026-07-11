import { validateEnv } from './env.schema';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  ENCRYPTION_KEY: '0'.repeat(64),
  JWT_ACCESS_SECRET: 'dev-access-secret-change-me',
  JWT_REFRESH_SECRET: 'dev-refresh-secret-change-me',
};
const strong = {
  ENCRYPTION_KEY: 'a'.repeat(64),
  JWT_ACCESS_SECRET: 'x'.repeat(40),
  JWT_REFRESH_SECRET: 'y'.repeat(40),
};

describe('validateEnv — production secret hardening', () => {
  it('allows the insecure dev defaults in development', () => {
    expect(() => validateEnv({ ...base, NODE_ENV: 'development' })).not.toThrow();
  });

  it('rejects dev-default JWT secrets in production', () => {
    expect(() => validateEnv({ ...base, ...strong, NODE_ENV: 'production', JWT_ACCESS_SECRET: 'dev-access-secret-change-me' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('rejects the all-zero ENCRYPTION_KEY in production', () => {
    expect(() => validateEnv({ ...base, ...strong, NODE_ENV: 'production', ENCRYPTION_KEY: '0'.repeat(64) })).toThrow(
      /ENCRYPTION_KEY/,
    );
  });

  it('rejects too-short JWT secrets in production', () => {
    expect(() => validateEnv({ ...base, ...strong, NODE_ENV: 'production', JWT_ACCESS_SECRET: 'short' })).toThrow(
      /JWT_ACCESS_SECRET/,
    );
  });

  it('rejects identical access & refresh secrets in production', () => {
    const same = 'z'.repeat(40);
    expect(() =>
      validateEnv({ ...base, ...strong, NODE_ENV: 'production', JWT_ACCESS_SECRET: same, JWT_REFRESH_SECRET: same }),
    ).toThrow(/must differ/);
  });

  it('accepts strong, distinct secrets in production', () => {
    expect(() => validateEnv({ ...base, ...strong, NODE_ENV: 'production' })).not.toThrow();
  });
});
