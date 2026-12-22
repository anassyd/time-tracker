import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  breakResponseSchema,
  correctTimeEntrySchema,
  idParamsSchema,
  listTimeEntriesQuerySchema,
  myTimeEntriesQuerySchema,
  timeEntryPageResponseSchema,
  timeEntryResponseSchema,
} from '@time-tracker/shared';
import { noBodySchema } from '../../lib/mappers.js';
import { ctx } from '../../plugins/auth.plugin.js';
import * as entries from './time-entries.service.js';

const security = [{ bearerAuth: [] }];
/** Clock and break actions take no body (server timestamps); an empty object is tolerated. */
const noBody = noBodySchema;

export const timeEntriesRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/clock-in',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['time-entries'],
        summary: 'Clock in (server time)',
        security,
        body: noBody,
        response: { 201: timeEntryResponseSchema },
      },
    },
    async (request, reply) => {
      const { user, db } = ctx(request);
      const entry = await entries.clockIn(db);
      request.log.info({ event: 'entry.clock_in', userId: user.id, entryId: entry.id }, 'clocked in');
      return reply.code(201).send(entry);
    },
  );

  app.post(
    '/clock-out',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['time-entries'],
        summary: 'Clock out (server time, applies break rules)',
        security,
        body: noBody,
        response: { 200: timeEntryResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const entry = await entries.clockOut(db);
      request.log.info({ event: 'entry.clock_out', userId: user.id, entryId: entry.id }, 'clocked out');
      return entry;
    },
  );

  app.post(
    '/:id/breaks',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['time-entries'],
        summary: 'Start a break on my open entry',
        security,
        params: idParamsSchema,
        body: noBody,
        response: { 201: breakResponseSchema },
      },
    },
    async (request, reply) => {
      const { user, db } = ctx(request);
      const brk = await entries.startBreak(db, request.params.id);
      request.log.info({ event: 'break.started', userId: user.id, breakId: brk.id }, 'break started');
      return reply.code(201).send(brk);
    },
  );

  app.get(
    '/my',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['time-entries'],
        summary: 'My time entries (paginated, newest first)',
        security,
        querystring: myTimeEntriesQuerySchema,
        response: { 200: timeEntryPageResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      return entries.listEntries(db, request.query, user.id);
    },
  );

  app.get(
    '/',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['time-entries'],
        summary: 'All time entries (admin) filtered by employee, date and status',
        security,
        querystring: listTimeEntriesQuerySchema,
        response: { 200: timeEntryPageResponseSchema },
      },
    },
    async (request) => {
      const { db } = ctx(request);
      return entries.listEntries(db, request.query);
    },
  );

  app.patch(
    '/:id',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['time-entries'],
        summary: 'Correct a time entry (admin, note required)',
        security,
        params: idParamsSchema,
        body: correctTimeEntrySchema,
        response: { 200: timeEntryResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const entry = await entries.correctEntry(db, request.params.id, request.body);
      request.log.info({ event: 'entry.corrected', entryId: entry.id, by: user.id }, 'entry corrected');
      return entry;
    },
  );

  app.patch(
    '/:id/approve',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['time-entries'],
        summary: 'Approve a time entry (admin)',
        security,
        params: idParamsSchema,
        body: noBody,
        response: { 200: timeEntryResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const entry = await entries.approveEntry(db, request.params.id);
      request.log.info({ event: 'entry.approved', entryId: entry.id, by: user.id }, 'entry approved');
      return entry;
    },
  );
};
