import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  createLeaveSchema,
  idParamsSchema,
  leaveListResponseSchema,
  leaveResponseSchema,
  listLeavesQuerySchema,
  updateLeaveSchema,
} from '@time-tracker/shared';
import { ctx } from '../../plugins/auth.plugin.js';
import * as leavesService from './leaves.service.js';

const security = [{ bearerAuth: [] }];

/** Leave / permission / excuse records, managed by admins (D-35). */
export const leavesRoutes: FastifyPluginAsyncZod = async (app) => {
  const admin = [app.authenticate, app.requireRole('admin')];

  app.get(
    '/',
    {
      onRequest: admin,
      schema: {
        tags: ['leaves'],
        summary: 'Leaves overlapping a date range, optionally for one employee (admin)',
        security,
        querystring: listLeavesQuerySchema,
        response: { 200: leaveListResponseSchema },
      },
    },
    async (request) => {
      const { db } = ctx(request);
      return { items: await leavesService.listLeaves(db, request.query) };
    },
  );

  app.post(
    '/',
    {
      onRequest: admin,
      schema: {
        tags: ['leaves'],
        summary: 'Record a leave, permission or excuse for an employee (admin)',
        security,
        body: createLeaveSchema,
        response: { 201: leaveResponseSchema },
      },
    },
    async (request, reply) => {
      const { user, db } = ctx(request);
      const leave = await leavesService.createLeave(db, request.body);
      request.log.info({ event: 'leave.created', leaveId: leave.id, employeeId: leave.userId, by: user.id }, 'leave created');
      return reply.code(201).send(leave);
    },
  );

  app.patch(
    '/:id',
    {
      onRequest: admin,
      schema: {
        tags: ['leaves'],
        summary: 'Edit a leave (admin)',
        security,
        params: idParamsSchema,
        body: updateLeaveSchema,
        response: { 200: leaveResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const leave = await leavesService.updateLeave(db, request.params.id, request.body);
      request.log.info({ event: 'leave.updated', leaveId: leave.id, by: user.id }, 'leave updated');
      return leave;
    },
  );

  app.delete(
    '/:id',
    {
      onRequest: admin,
      schema: {
        tags: ['leaves'],
        summary: 'Delete a leave (admin)',
        security,
        params: idParamsSchema,
        response: { 200: leaveResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const leave = await leavesService.deleteLeave(db, request.params.id);
      request.log.info({ event: 'leave.deleted', leaveId: leave.id, by: user.id }, 'leave deleted');
      return leave;
    },
  );
};
