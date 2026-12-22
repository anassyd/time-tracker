import { randomUUID } from 'node:crypto';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import type {
  AuthSession,
  ForgotPasswordInput,
  LoginInput,
  Profile,
  RegisterInput,
  RegisterResponse,
} from '@time-tracker/shared';
import type { AppConfig } from '../../config/env.js';
import { AppError, fromPostgrest } from '../../lib/errors.js';
import { profileRowSchema, toProfile } from '../../lib/mappers.js';
import { createAnonClient, createUserClient } from '../../lib/supabase.js';

const AVATAR_BUCKET = 'avatars';
const SIGNED_URL_SECONDS = 60 * 60;
const PROFILE_SELECT = 'id, name, email, role, weekly_target_hours, avatar_path, created_at';

/** Loads the caller's profile (RLS: own row) with a signed avatar URL. */
export async function getProfile(db: SupabaseClient, userId: string): Promise<Profile> {
  const { data, error } = await db.from('profiles').select(PROFILE_SELECT).eq('id', userId).maybeSingle();
  if (error) throw fromPostgrest(error);
  if (!data) throw new AppError('NOT_FOUND', 'Profile not found');
  const row = profileRowSchema.parse(data);
  let avatarUrl: string | null = null;
  if (row.avatar_path) {
    const signed = await db.storage.from(AVATAR_BUCKET).createSignedUrl(row.avatar_path, SIGNED_URL_SECONDS);
    avatarUrl = signed.data?.signedUrl ?? null;
  }
  return toProfile(row, avatarUrl);
}

async function toAuthSession(config: AppConfig, session: Session): Promise<AuthSession> {
  const db = createUserClient(config, session.access_token);
  const user = await getProfile(db, session.user.id);
  const expiresAt = session.expires_at ?? Math.floor(Date.now() / 1000) + session.expires_in;
  return { accessToken: session.access_token, expiresAt, user };
}

function authErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return undefined;
}

export async function register(config: AppConfig, input: RegisterInput): Promise<RegisterResponse> {
  const supabase = createAnonClient(config);
  // Role is never taken from the client: the handle_new_user trigger always creates 'employee'.
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { name: input.name } },
  });
  if (error) {
    const code = authErrorCode(error);
    if (code === 'user_already_exists' || code === 'email_exists') {
      throw new AppError('AUTH_EMAIL_TAKEN', 'This email cannot be used to register');
    }
    if (code === 'weak_password' || code === 'email_address_invalid' || code === 'validation_failed') {
      throw new AppError('VALIDATION_ERROR', error.message);
    }
    if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') {
      throw new AppError('RATE_LIMITED', 'Too many requests, please try again later');
    }
    const internal = new AppError('INTERNAL_ERROR', 'Registration failed');
    internal.cause = error;
    throw internal;
  }
  if (!data.session) {
    return { message: 'Registration successful. Please confirm your email before signing in.', session: null };
  }
  return { message: 'Registration successful', session: await toAuthSession(config, data.session) };
}

export async function login(config: AppConfig, input: LoginInput): Promise<AuthSession> {
  const supabase = createAnonClient(config);
  const { data, error } = await supabase.auth.signInWithPassword({ email: input.email, password: input.password });
  if (error || !data.session) {
    const code = authErrorCode(error);
    if (code === 'over_request_rate_limit') throw new AppError('RATE_LIMITED', 'Too many requests, please try again later');
    // Generic on purpose: no account enumeration.
    throw new AppError('AUTH_INVALID_CREDENTIALS', 'Invalid email or password');
  }
  return toAuthSession(config, data.session);
}

export async function forgotPassword(config: AppConfig, input: ForgotPasswordInput): Promise<void> {
  const supabase = createAnonClient(config);
  const redirectTo = input.redirectTo ?? config.PASSWORD_RESET_REDIRECT_URL;
  // Errors are intentionally not surfaced (generic response, no enumeration).
  await supabase.auth.resetPasswordForEmail(input.email, redirectTo ? { redirectTo } : undefined);
}

export type AvatarMime = 'image/jpeg' | 'image/png' | 'image/webp';

/** Detects the image type by magic bytes (never trusts the client's content type). */
export function detectImageType(buf: Buffer): { mime: AvatarMime; ext: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { mime: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { mime: 'image/png', ext: 'png' };
  }
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp' };
  }
  return null;
}

export async function uploadAvatar(db: SupabaseClient, userId: string, file: Buffer): Promise<Profile> {
  const type = detectImageType(file);
  if (!type) throw new AppError('INVALID_FILE', 'Only JPEG, PNG or WebP images are allowed');

  const { data: current, error: readError } = await db
    .from('profiles')
    .select('avatar_path')
    .eq('id', userId)
    .maybeSingle();
  if (readError) throw fromPostgrest(readError);
  const oldPath = profileRowSchema.pick({ avatar_path: true }).nullable().parse(current)?.avatar_path ?? null;

  const path = `${userId}/${randomUUID()}.${type.ext}`;
  const upload = await db.storage.from(AVATAR_BUCKET).upload(path, file, { contentType: type.mime, upsert: false });
  if (upload.error) {
    const internal = new AppError('INTERNAL_ERROR', 'Avatar upload failed');
    internal.cause = upload.error;
    throw internal;
  }
  const { error: updateError } = await db.from('profiles').update({ avatar_path: path }).eq('id', userId);
  if (updateError) {
    await db.storage.from(AVATAR_BUCKET).remove([path]);
    throw fromPostgrest(updateError);
  }
  if (oldPath && oldPath !== path) await db.storage.from(AVATAR_BUCKET).remove([oldPath]);
  return getProfile(db, userId);
}
