import { sniffImageType } from './media.service';

describe('sniffImageType', () => {
  it('detects PNG from magic bytes', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    expect(sniffImageType(png)).toBe('image/png');
  });

  it('detects JPEG', () => {
    expect(sniffImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
  });

  it('detects GIF', () => {
    expect(sniffImageType(Buffer.from('GIF89a'))).toBe('image/gif');
  });

  it('detects WebP', () => {
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBP')]);
    expect(sniffImageType(webp)).toBe('image/webp');
  });

  it('returns null for non-image bytes (spoofed content)', () => {
    expect(sniffImageType(Buffer.from('not an image at all'))).toBeNull();
    expect(sniffImageType(Buffer.from([0x00, 0x01, 0x02]))).toBeNull();
  });

  it('does not crash on short buffers', () => {
    expect(sniffImageType(Buffer.from([0xff]))).toBeNull();
    expect(sniffImageType(Buffer.alloc(0))).toBeNull();
  });
});
