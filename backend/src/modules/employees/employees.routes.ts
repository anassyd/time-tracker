import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  createEmployeeSchema,
  employeeListResponseSchema,
  employeeResponseSchema,
  idParamsSchema,
  updateEmployeeSchema,
} from '@time-tracker/shared';
import type { AppConfig } from '../../config/env.js';
import { ctx } from '../../plugins/auth.plugin.js';
import * as employeesService from './employees.service.js';

const security = [{ bearerAuth: [] }];

/** Employee management for admins (D-32). Responses never include passwords or credentials. */
export const employeesRoutes: FastifyPluginAsyncZod<{ config: AppConfig }> = async (app, { config }) => {
  app.get(
    '/',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['employees'],
        summary: 'All accounts with name, email and role (admin)',
        security,
        response: { 200: employeeListResponseSchema },
      },
    },
    async (request) => {
      const { db } = ctx(request);
      return { items: await employeesService.listEmployees(db) };
    },
  );

  app.post(
    '/',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['employees'],
        summary: 'Invite a new employee by email; they set their own password (admin)',
        security,
        body: createEmployeeSchema,
        response: { 201: employeeResponseSchema },
      },
    },
    async (request, reply) => {
      const { user, db } = ctx(request);
      const employee = await employeesService.inviteEmployee(config, db, request.body);
      request.log.info({ event: 'employee.invited', employeeId: employee.id, by: user.id }, 'employee invited');
      return reply.code(201).send(employee);
    },
  );

  app.patch(
    '/:id',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['employees'],
        summary: 'Edit an employee name and weekly target hours (admin)',
        security,
        params: idParamsSchema,
        body: updateEmployeeSchema,
        response: { 200: employeeResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const employee = await employeesService.updateEmployee(db, request.params.id, request.body);
      request.log.info({ event: 'employee.updated', employeeId: employee.id, by: user.id }, 'employee updated');
      return employee;
    },
  );

  app.delete(
    '/:id',
    {
      onRequest: [app.authenticate, app.requireRole('admin')],
      schema: {
        tags: ['employees'],
        summary: 'Delete an employee and all their data (admin)',
        security,
        params: idParamsSchema,
        response: { 200: employeeResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      const employee = await employeesService.deleteEmployee(config, db, user.id, request.params.id);
      request.log.info({ event: 'employee.deleted', employeeId: employee.id, by: user.id }, 'employee deleted');
      return employee;
    },
  );
};
