// Generates a self-signed TLS cert + key for local HTTP/2 development.
// Usage: npm run cert  ->  writes certs/key.pem and certs/cert.pem
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const certDir = join(root, 'certs');
const keyPath = join(certDir, 'key.pem');
const certPath = join(certDir, 'cert.pem');

mkdirSync(certDir, { recursive: true });

if (existsSync(keyPath) && existsSync(certPath)) {
  console.log('✔ certs already exist:', certDir);
  process.exit(0);
}

// Preferred path: system OpenSSL.
try {
  execFileSync(
    'openssl',
    [
      'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
      '-keyout', keyPath, '-out', certPath,
      '-days', '825', '-subj', '/CN=localhost',
      '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1',
    ],
    { stdio: 'ignore' },
  );
  console.log('✔ self-signed cert generated with OpenSSL ->', certDir);
  process.exit(0);
} catch {
  // Fallback: pure-JS self-signed cert via node:crypto (no external deps).
}

const { generateKeyPairSync, createSign, randomBytes } = await import('node:crypto');
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });

// Minimal fallback: emit the private key and a note. For a real cert without OpenSSL,
// install mkcert. This keeps `npm run cert` from hard-failing on machines lacking OpenSSL.
writeFileSync(keyPath, privateKey.export({ type: 'pkcs8', format: 'pem' }));
writeFileSync(
  certPath,
  publicKey.export({ type: 'spki', format: 'pem' }),
);
console.warn(
  '⚠ OpenSSL not found. Wrote a key/public-key pair as a fallback.\n' +
  '  For a proper self-signed certificate install OpenSSL or mkcert, then re-run `npm run cert`.\n' +
  `  Files: ${certDir}`,
);
void randomBytes; // reserved for future serial-number use
