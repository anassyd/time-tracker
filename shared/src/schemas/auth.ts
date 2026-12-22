import { z } from 'zod';
import { isoDateTimeSchema, uuidSchema } from './common.js';

export const roleSchema = z.enum(['employee', 'admin']);
export type Role = z.infer<typeof roleSchema>;

export const emailSchema = z.email().max(254).transform((v) => v.trim().toLowerCase());
export const passwordSchema = z.string().min(8).max(72);
export const nameSchema = z.string().trim().min(1).max(120);

export const registerSchema = z
  .object({ name: nameSchema, email: emailSchema, password: passwordSchema })
  .strict();
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z
  .object({ email: emailSchema, password: z.string().min(1).max(72) })
  .strict();
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
    /** Optional deep link / URL the reset email should open (must be allow-listed in Supabase Auth). */
    redirectTo: z.url().max(500).optional(),
  })
  .strict();
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const profileResponseSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  weeklyTargetHours: z.number(),
  /** Short-lived signed URL of the private avatar, or null. */
  avatarUrl: z.string().nullable(),
  createdAt: isoDateTimeSchema,
});
export type Profile = z.infer<typeof profileResponseSchema>;

export const authSessionResponseSchema = z.object({
  accessToken: z.string(),
  /** Unix epoch seconds when the access token expires (auto-logout, G-08). */
  expiresAt: z.number().int(),
  user: profileResponseSchema,
});
export type AuthSession = z.infer<typeof authSessionResponseSchema>;

/** Register returns a session when email confirmation is disabled, otherwise only the message. */
export const registerResponseSchema = z.object({
  message: z.string(),
  session: authSessionResponseSchema.nullable(),
});
export type RegisterResponse = z.infer<typeof registerResponseSchema>;

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
