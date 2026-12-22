import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, decodeProtectedHeader, errors as joseErrors, jwtVerify, type JWTPayload } from 'jose';
import { roleSchema, type Role } from '@time-tracker/shared';
import type { AppConfig } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { createUserClient } from '../lib/supabase.js';

export interface AuthUser {
  id: string;
  email: string | null;
  role: Role;
  token: string;
}

export interface RequestContext {
  user: AuthUser;
  /** Supabase client carrying the caller's JWT (RLS applies). */
  db: SupabaseClient;
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireRole: (...roles: Role[]) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
  interface FastifyRequest {
    authUser: AuthUser | null;
    db: SupabaseClient | null;
  }
}

/** Returns the authenticated context or throws 401 (use only behind `authenticate`). */
export function ctx(request: FastifyRequest): RequestContext {
  if (!request.authUser || !request.db) throw new AppError('AUTH_REQUIRED', 'Authentication required');
  return { user: request.authUser, db: request.db };
}

export const authPlugin = fp(
  async (app: FastifyInstance, opts: { config: AppConfig }): Promise<void> => {
    const { config } = opts;
    const issuer = `${config.SUPABASE_URL.replace(/\/$/, '')}/auth/v1`;
    const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));
    const hsSecret = config.SUPABASE_JWT_SECRET ? new TextEncoder().encode(config.SUPABASE_JWT_SECRET) : null;

    async function verify(token: string): Promise<JWTPayload> {
      const verifyOptions = { issuer, audience: 'authenticated' };
      const header = decodeProtectedHeader(token);
      if (header.alg === 'HS256') {
        if (!hsSecret) throw new AppError('AUTH_REQUIRED', 'Invalid token');
        return (await jwtVerify(token, hsSecret, verifyOptions)).payload;
      }
      return (await jwtVerify(token, jwks, verifyOptions)).payload;
    }

    app.decorateRequest('authUser', null);
    app.decorateRequest('db', null);

    app.decorate('authenticate', async (request: FastifyRequest): Promise<void> => {
      const header = request.headers.authorization;
      const match = header ? /^Bearer\s+(\S+)$/i.exec(header) : null;
      const token = match?.[1];
      if (!token) throw new AppError('AUTH_REQUIRED', 'Authentication required');

      let payload: JWTPayload;
      try {
        payload = await verify(token);
      } catch (error: unknown) {
        if (error instanceof AppError) throw error;
        if (error instanceof joseErrors.JWTExpired) throw new AppError('AUTH_TOKEN_EXPIRED', 'Session expired');
        if (error instanceof joseErrors.JOSEError || error instanceof TypeError) {
          throw new AppError('AUTH_REQUIRED', 'Invalid token');
        }
        throw error;
      }
      if (typeof payload.sub !== 'string') throw new AppError('AUTH_REQUIRED', 'Invalid token');
      const role = roleSchema.safeParse(payload['app_role']);
      if (!role.success) throw new AppError('FORBIDDEN', 'Your account has no role assigned');

      request.authUser = {
        id: payload.sub,
        email: typeof payload['email'] === 'string' ? payload['email'] : null,
        role: role.data,
        token,
      };
      request.db = createUserClient(config, token);
    });

    app.decorate(
      'requireRole',
      (...roles: Role[]) =>
        async (request: FastifyRequest): Promise<void> => {
          const user = request.authUser;
          if (!user) throw new AppError('AUTH_REQUIRED', 'Authentication required');
          if (!roles.includes(user.role)) throw new AppError('FORBIDDEN', 'You are not allowed to do this');
        },
    );
  },
  { name: 'auth' },
);
