import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
loadEnv();

import { readFileSync } from 'node:fs';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import multipart from '@fastify/multipart';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { registerSearchQueryRoute } from './search/search.module';
import { getProtoPath, GRPC_PACKAGE } from './grpc/proto-path';

function truthy(v: string | undefined, dflt = false): boolean {
  if (v === undefined) return dflt;
  return ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
}

/** Build a Fastify adapter with HTTP/2 + TLS when certs are present, else plain HTTP/1. */
function buildAdapter(logger: Logger): FastifyAdapter {
  if (truthy(process.env.TLS_ENABLED, true)) {
    try {
      const https = {
        key: readFileSync(process.env.TLS_KEY_PATH ?? './certs/key.pem'),
        cert: readFileSync(process.env.TLS_CERT_PATH ?? './certs/cert.pem'),
        allowHTTP1: true,
      };
      // http2 + https => HTTP/2 over TLS (h2), with HTTP/1.1 fallback.
      return new FastifyAdapter({ http2: true, https } as never);
    } catch {
      logger.warn('TLS certs not found — starting HTTP/1 without TLS. Run `npm run cert` to enable HTTP/2.');
    }
  }
  return new FastifyAdapter();
}

async function bootstrap(): Promise<void> {
  const logger = new Logger('bootstrap');
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, buildAdapter(logger));

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
    // Include the custom QUERY method so its CORS preflight succeeds.
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'QUERY'],
  });
  await app.register(cookie);
  // Post media uploads (images). Cap per-file at ~1 MB (Bluesky blob limit is ~976 KB).
  await app.register(multipart, { limits: { fileSize: 1_000_000, files: 1 } });

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }),
  );

  // Register the HTTP QUERY search route on the raw Fastify instance (before listen).
  registerSearchQueryRoute(app);

  // Attach the gRPC microservice (HTTP/2 transport) as a hybrid app.
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: GRPC_PACKAGE,
      protoPath: getProtoPath(),
      url: process.env.GRPC_URL ?? '0.0.0.0:50051',
    },
  });
  await app.startAllMicroservices();

  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 4000);
  // Bind dual-stack (IPv6 `::` also accepts IPv4) so both `127.0.0.1` and `::1` are served.
  // Browsers resolve `localhost` to IPv6 `::1` first; an IPv4-only bind breaks CORS preflights.
  const host = process.env.HOST ?? '::';
  await app.listen(port, host);

  const scheme = truthy(process.env.TLS_ENABLED, true) ? 'https' : 'http';
  logger.log(`API ready on ${scheme}://localhost:${port}`);
}

void bootstrap();
