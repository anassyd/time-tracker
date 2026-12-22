import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { reportQuerySchema, reportSummaryResponseSchema } from '@time-tracker/shared';
import { ctx } from '../../plugins/auth.plugin.js';
import * as reports from './reports.service.js';

const security = [{ bearerAuth: [] }];

export const reportsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/summary',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['reports'],
        summary: 'Hours per employee per day / week / month (admin)',
        security,
        querystring: reportQuerySchema,
        response: { 200: reportSummaryResponseSchema },
      },
    },
    async (request) => {
      const { db } = ctx(request);
      return reports.getSummary(db, request.query);
    },
  );

  app.get(
    '/export',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['reports'],
        summary: 'Export the report as CSV (admin); also stored in the private exports bucket',
        security,
        produces: ['text/csv'],
        querystring: reportQuerySchema,
        response: { 200: z.string().describe('CSV file') },
      },
    },
    async (request, reply) => {
      const { user, db } = ctx(request);
      const summary = await reports.getSummary(db, request.query);
      const csv = reports.toCsv(summary);
      const path = await reports.storeExport(db, user.id, csv);
      request.log.info({ event: 'report.exported', by: user.id, rows: summary.rows.length }, 'report exported');
      const filename = `time-report-${request.query.from}_${request.query.to}.csv`;
      return reply
        .header('content-type', 'text/csv; charset=utf-8')
        .header('content-disposition', `attachment; filename="${filename}"`)
        .header('x-export-path', path)
        .serializer((payload: unknown) => String(payload))
        .send(csv);
    },
  );
};
