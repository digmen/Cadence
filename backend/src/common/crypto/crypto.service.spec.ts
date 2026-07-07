import { CryptoService } from './crypto.service';
import type { AppConfigService } from '../../config/app-config.service';

const KEY = '0'.repeat(64); // 32 bytes hex
const config = { get: () => KEY } as unknown as AppConfigService;

describe('CryptoService', () => {
  const crypto = new CryptoService(config);

  it('round-trips a secret', () => {
    const secret = 'oauth-access-token-abc123';
    const enc = crypto.encrypt(secret);
    expect(enc).not.toContain(secret);
    expect(enc.split('.')).toHaveLength(3);
    expect(crypto.decrypt(enc)).toBe(secret);
  });

  it('produces a different ciphertext each time (random IV)', () => {
    const a = crypto.encrypt('same');
    const b = crypto.encrypt('same');
    expect(a).not.toBe(b);
    expect(crypto.decrypt(a)).toBe('same');
    expect(crypto.decrypt(b)).toBe('same');
  });

  it('rejects tampered ciphertext (auth tag)', () => {
    const enc = crypto.encrypt('secret');
    const [iv, tag, data] = enc.split('.');
    const tampered = [iv, tag, Buffer.from('evil').toString('base64')].join('.');
    expect(() => crypto.decrypt(tampered)).toThrow();
  });

  it('throws on malformed input', () => {
    expect(() => crypto.decrypt('not-valid')).toThrow('Malformed ciphertext');
  });
});
