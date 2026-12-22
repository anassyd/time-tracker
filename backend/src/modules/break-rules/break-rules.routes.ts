import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { breakRuleListResponseSchema } from '@time-tracker/shared';
import { fromPostgrest } from '../../lib/errors.js';
import { breakRuleRowSchema, toBreakRule } from '../../lib/mappers.js';
import { ctx } from '../../plugins/auth.plugin.js';

/** D-08: read-only break rules so clients can warn before clock-out. */
export const breakRulesRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['break-rules'],
        summary: 'Mandatory break rules',
        security: [{ bearerAuth: [] }],
        response: { 200: breakRuleListResponseSchema },
      },
    },
    async (request) => {
      const { db } = ctx(request);
      const { data, error } = await db
        .from('break_rules')
        .select('id, min_work_minutes, required_break_minutes')
        .order('min_work_minutes', { ascending: true });
      if (error) throw fromPostgrest(error);
      return { items: z.array(breakRuleRowSchema).parse(data).map(toBreakRule) };
    },
  );
};
