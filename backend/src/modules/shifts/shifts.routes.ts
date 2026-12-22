import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  createShiftSchema,
  idParamsSchema,
  listShiftsQuerySchema,
  myShiftsQuerySchema,
  shiftListResponseSchema,
  shiftResponseSchema,
  updateShiftSchema,
} from '@time-tracker/shared';
import { ctx } from '../../plugins/auth.plugin.js';
import * as shiftsService from './shifts.service.js';

const security = [{ bearerAuth: [] }];

export const shiftsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/my',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['shifts'],
        summary: 'My upcoming shifts (default: today + 13 days)',
        security,
        querystring: myShiftsQuerySchema,
        response: { 200: shiftListResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      return { items: await shiftsService.listMyShifts(db, user.id, request.query) };
    },
  );

  app.get(
    '/',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['shifts'],
        summary: 'All shifts (admin) filtered by employee and week or date range',
        security,
        querystring: listShiftsQuerySchema,
        response: { 200: shiftListResponseSchema },
      },
    },
    async (request) => {
      const { db } = ctx(request);
      return { items: await shiftsService.listShifts(db, request.query) };
    },
  );

  app.post(
    '/',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['shifts'],
        summary: 'Create a shift (admin)',
        security,
        body: createShiftSchema,
        response: { 201: shiftResponseSchema },
      },
    },
    async (request, reply) => {
      const { user, db } = ctx(request);
      const shift = await shiftsService.createShift(db, request.body);
      request.log.info({ event: 'shift.created', shiftId: shift.id, by: user.id }, 'shift created');
      return reply.code(201).send(shift);
    },
  );

  app.patch(
    '/:id',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['shifts'],
        summary: 'Update or cancel a shift (admin)',
        security,
        params: idParamsSchema,
        body: updateShiftSchema,
        response: { 200: shiftResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const shift = await shiftsService.updateShift(db, request.params.id, request.body);
      request.log.info({ event: 'shift.updated', shiftId: shift.id, by: user.id }, 'shift updated');
      return shift;
    },
  );
};
