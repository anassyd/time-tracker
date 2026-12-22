import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { AppConfig } from '../config/env.js';

/** Stricter limit for login / register / forgot-password (per route `config.rateLimit`). */
export const AUTH_RATE_LIMIT = { max: 20, timeWindow: '1 minute' } as const;

export const securityPlugin = fp(
  async (app: FastifyInstance, opts: { config: AppConfig }): Promise<void> => {
    const allowList = new Set(opts.config.CORS_ORIGINS);
    await app.register(helmet, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } });
    await app.register(cors, {
      origin: (origin, cb) => {
        // Native mobile apps and curl send no Origin header.
        if (!origin || allowList.has(origin)) return cb(null, true);
        return cb(null, false);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Authorization', 'Content-Type', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id', 'Content-Disposition', 'X-Export-Path'],
    });
    await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });
  },
  { name: 'security' },
);
