import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import multipart from '@fastify/multipart';
import swagger from '@fastify/swagger';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { AVATAR_MAX_BYTES } from '@time-tracker/shared';
import type { AppConfig } from './config/env.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { employeesRoutes } from './modules/employees/employees.routes.js';
import { breakRulesRoutes } from './modules/break-rules/break-rules.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { leavesRoutes } from './modules/leaves/leaves.routes.js';
import { reportsRoutes } from './modules/reports/reports.routes.js';
import { shiftsRoutes } from './modules/shifts/shifts.routes.js';
import { breaksRoutes } from './modules/time-entries/breaks.routes.js';
import { timeEntriesRoutes } from './modules/time-entries/time-entries.routes.js';
import { authPlugin } from './plugins/auth.plugin.js';
import { errorsPlugin } from './plugins/errors.plugin.js';
import { securityPlugin } from './plugins/security.plugin.js';

export interface BuildAppOptions {
  config: AppConfig;
  logger?: FastifyServerOptions['logger'];
}

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,128}$/;

export async function buildApp(opts: BuildAppOptions): Promise<FastifyInstance> {
  const { config } = opts;
  const app = Fastify({
    logger: opts.logger ?? {
      level: config.LOG_LEVEL,
      redact: {
        paths: [
          'req.headers.authorization',
          'req.headers.cookie',
          '*.password',
          '*.accessToken',
          '*.refreshToken',
          '*.token',
          '*.access_token',
          '*.refresh_token',
        ],
        censor: '[redacted]',
      },
    },
    bodyLimit: 1024 * 1024,
    requestIdHeader: false,
    genReqId: (req) => {
      const incoming = req.headers['x-request-id'];
      return typeof incoming === 'string' && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
    },
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  // Clients often send `Content-Type: application/json` with an empty body on action routes (clock-in, …).
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (_req, body, done) => {
    const text = typeof body === 'string' ? body : body.toString('utf8');
    if (text.trim().length === 0) return done(null, {});
    try {
      done(null, JSON.parse(text) as unknown);
    } catch {
      const err = Object.assign(new Error('Body is not valid JSON'), { statusCode: 400 });
      done(err, undefined);
    }
  });

  app.addHook('onSend', async (request, reply) => {
    reply.header('x-request-id', request.id);
  });

  await app.register(errorsPlugin);
  await app.register(securityPlugin, { config });
  await app.register(authPlugin, { config });
  await app.register(multipart, { limits: { fileSize: AVATAR_MAX_BYTES, files: 1, fields: 5 } });

  if (config.SWAGGER_ENABLED) {
    await app.register(swagger, {
      openapi: {
        info: { title: 'Time Tracker API', version: '0.1.0' },
        components: { securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
      },
      transform: jsonSchemaTransform,
    });
    app.get('/docs/json', { schema: { hide: true } }, async () => app.swagger());
  }

  await app.register(healthRoutes);
  await app.register(authRoutes, { prefix: '/auth', config });
  await app.register(shiftsRoutes, { prefix: '/shifts' });
  await app.register(timeEntriesRoutes, { prefix: '/time-entries' });
  await app.register(breaksRoutes, { prefix: '/breaks' });
  await app.register(reportsRoutes, { prefix: '/reports' });
  await app.register(breakRulesRoutes, { prefix: '/break-rules' });
  await app.register(employeesRoutes, { prefix: '/employees', config });
  await app.register(leavesRoutes, { prefix: '/leaves' });

  return app;
}
