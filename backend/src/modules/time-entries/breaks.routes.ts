import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { breakResponseSchema, idParamsSchema } from '@time-tracker/shared';
import { noBodySchema } from '../../lib/mappers.js';
import { ctx } from '../../plugins/auth.plugin.js';
import { endBreak } from './time-entries.service.js';

export const breaksRoutes: FastifyPluginAsyncZod = async (app) => {
  app.patch(
    '/:id/end',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['breaks'],
        summary: 'End my running break (server time)',
        security: [{ bearerAuth: [] }],
        params: idParamsSchema,
        body: noBodySchema,
        response: { 200: breakResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const brk = await endBreak(db, request.params.id);
      request.log.info({ event: 'break.ended', userId: user.id, breakId: brk.id }, 'break ended');
      return brk;
    },
  );
};
