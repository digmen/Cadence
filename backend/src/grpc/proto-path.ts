import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Resolve the shared proto file across dev (ts), test (jest), and prod (dist) layouts. */
export function getProtoPath(): string {
  const candidates = [
    join(process.cwd(), '..', 'proto', 'publisher.proto'), // cwd = backend
    join(process.cwd(), 'proto', 'publisher.proto'),
    join(__dirname, '..', '..', '..', 'proto', 'publisher.proto'), // dist/grpc -> repo/proto
  ];
  const found = candidates.find((p) => existsSync(p));
  if (!found) {
    throw new Error(`publisher.proto not found. Looked in:\n${candidates.join('\n')}`);
  }
  return found;
}

export const GRPC_PACKAGE = 'publisher';
