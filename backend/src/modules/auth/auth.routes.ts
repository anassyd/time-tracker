import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  AVATAR_MAX_BYTES,
  authSessionResponseSchema,
  forgotPasswordSchema,
  loginSchema,
  messageResponseSchema,
  profileResponseSchema,
  registerResponseSchema,
  registerSchema,
} from '@time-tracker/shared';
import type { AppConfig } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { ctx } from '../../plugins/auth.plugin.js';
import { AUTH_RATE_LIMIT } from '../../plugins/security.plugin.js';
import * as authService from './auth.service.js';

export const authRoutes: FastifyPluginAsyncZod<{ config: AppConfig }> = async (app, { config }) => {
  app.post(
    '/register',
    {
      config: { rateLimit: AUTH_RATE_LIMIT },
      schema: {
        tags: ['auth'],
        summary: 'Register an employee account',
        body: registerSchema,
        response: { 201: registerResponseSchema },
      },
    },
    async (request, reply) => {
      const result = await authService.register(config, request.body);
      request.log.info({ event: 'auth.registered' }, 'user registered');
      return reply.code(201).send(result);
    },
  );

  app.post(
    '/login',
    {
      config: { rateLimit: AUTH_RATE_LIMIT },
      schema: {
        tags: ['auth'],
        summary: 'Sign in with email and password',
        body: loginSchema,
        response: { 200: authSessionResponseSchema },
      },
    },
    async (request) => {
      const session = await authService.login(config, request.body);
      request.log.info({ event: 'auth.login', userId: session.user.id }, 'user signed in');
      return session;
    },
  );

  app.post(
    '/forgot-password',
    {
      config: { rateLimit: AUTH_RATE_LIMIT },
      schema: {
        tags: ['auth'],
        summary: 'Send a password reset email',
        body: forgotPasswordSchema,
        response: { 202: messageResponseSchema },
      },
    },
    async (request, reply) => {
      await authService.forgotPassword(config, request.body);
      return reply
        .code(202)
        .send({ message: 'If an account exists for this email, a password reset link has been sent.' });
    },
  );

  app.get(
    '/me',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['auth'],
        summary: 'Current user profile',
        security: [{ bearerAuth: [] }],
        response: { 200: profileResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      return authService.getProfile(db, user.id);
    },
  );

  app.put(
    '/me/avatar',
    {
      onRequest: [app.authenticate],
      schema: {
        tags: ['auth'],
        summary: 'Upload the profile picture (multipart, field "file", max 2 MB)',
        security: [{ bearerAuth: [] }],
        consumes: ['multipart/form-data'],
        response: { 200: profileResponseSchema },
      },
    },
    async (request) => {
      const { user, db } = ctx(request);
      if (!request.isMultipart()) throw new AppError('INVALID_FILE', 'Expected multipart/form-data with a file');
      const file = await request.file({ limits: { fileSize: AVATAR_MAX_BYTES, files: 1 } });
      if (!file) throw new AppError('INVALID_FILE', 'No file uploaded');
      const buffer = await file.toBuffer();
      if (file.file.truncated) throw new AppError('PAYLOAD_TOO_LARGE', 'The image must be 2 MB or smaller');
      const profile = await authService.uploadAvatar(db, user.id, buffer);
      request.log.info({ event: 'profile.avatar_updated', userId: user.id }, 'avatar updated');
      return profile;
    },
  );
};
