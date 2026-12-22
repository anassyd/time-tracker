import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateEmployeeInput, Employee, UpdateEmployeeInput } from '@time-tracker/shared';
import type { AppConfig } from '../../config/env.js';
import { AppError, fromPostgrest } from '../../lib/errors.js';
import { profileRowSchema } from '../../lib/mappers.js';
import { createAdminClient } from '../../lib/supabase.js';
import { toIso } from '../../lib/time.js';

const EMPLOYEE_SELECT = 'id, name, email, role, weekly_target_hours, avatar_path, created_at';
type ProfileRow = z.infer<typeof profileRowSchema>;

function toEmployee(row: ProfileRow): Employee {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    weeklyTargetHours: row.weekly_target_hours,
    createdAt: toIso(row.created_at),
  };
}

function authErrorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string') {
    return error.code;
  }
  return undefined;
}

/** All accounts, read with the caller's JWT (admin RLS), ordered by name. */
export async function listEmployees(db: SupabaseClient): Promise<Employee[]> {
  const { data, error } = await db.from('profiles').select(EMPLOYEE_SELECT).order('name').limit(1000);
  if (error) throw fromPostgrest(error);
  return z.array(profileRowSchema).parse(data).map(toEmployee);
}

async function findEmployee(db: SupabaseClient, id: string): Promise<ProfileRow> {
  const { data, error } = await db.from('profiles').select(EMPLOYEE_SELECT).eq('id', id).maybeSingle();
  if (error) throw fromPostgrest(error, 'EMPLOYEE_NOT_FOUND');
  if (!data) throw new AppError('EMPLOYEE_NOT_FOUND', 'Employee not found');
  return profileRowSchema.parse(data);
}

/**
 * Invites a new employee by email (D-32). Supabase sends the invite; the employee sets their own
 * password through the link, so no password is ever chosen, sent or stored by the admin.
 * The handle_new_user trigger creates the profile with role 'employee'.
 */
export async function inviteEmployee(
  config: AppConfig,
  db: SupabaseClient,
  input: CreateEmployeeInput,
): Promise<Employee> {
  // Supabase silently re-sends an invite to a pending (not yet accepted) address instead of failing,
  // so check existing accounts first (admin RLS sees all profiles).
  const { data: existing, error: existingError } = await db
    .from('profiles')
    .select('id')
    .eq('email', input.email)
    .limit(1);
  if (existingError) throw fromPostgrest(existingError);
  if (existing.length > 0) throw new AppError('AUTH_EMAIL_TAKEN', 'An account with this email already exists');

  // Service role: creating a user is an Auth-admin operation; no user JWT is allowed to do it.
  const admin = createAdminClient(config);
  const { data, error } = await admin.auth.admin.inviteUserByEmail(input.email, {
    data: { name: input.name },
    ...(config.PASSWORD_RESET_REDIRECT_URL ? { redirectTo: config.PASSWORD_RESET_REDIRECT_URL } : {}),
  });
  if (error) {
    const code = authErrorCode(error);
    if (code === 'user_already_exists' || code === 'email_exists') {
      throw new AppError('AUTH_EMAIL_TAKEN', 'An account with this email already exists');
    }
    if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') {
      throw new AppError('RATE_LIMITED', 'Too many invites, please try again later');
    }
    if (code === 'email_address_invalid' || code === 'validation_failed') {
      throw new AppError('VALIDATION_ERROR', 'The email address is not valid', [
        { path: 'email', message: 'The email address is not valid' },
      ]);
    }
    const internal = new AppError('INTERNAL_ERROR', 'The employee could not be invited');
    internal.cause = error;
    throw internal;
  }

  // weekly_target_hours is not writable by `authenticated` (column grants), so set it with the
  // service client — the caller already passed the admin guard.
  const { error: updateError } = await admin
    .from('profiles')
    .update({ weekly_target_hours: input.weeklyTargetHours ?? 40 })
    .eq('id', data.user.id);
  if (updateError) throw fromPostgrest(updateError);

  return toEmployee(await findEmployee(db, data.user.id));
}

/**
 * Permanently deletes an employee account. Profile, shifts, time entries and breaks go with it
 * (ON DELETE CASCADE); the avatar files are removed from Storage. Admin accounts and the caller's
 * own account are refused.
 */
export async function deleteEmployee(
  config: AppConfig,
  db: SupabaseClient,
  callerId: string,
  id: string,
): Promise<Employee> {
  // Visibility check with the caller's own client first (RLS), before any service-role call.
  const target = await findEmployee(db, id);
  if (target.id === callerId) {
    throw new AppError('EMPLOYEE_NOT_DELETABLE', 'You cannot delete your own account');
  }
  if (target.role !== 'employee') {
    throw new AppError('EMPLOYEE_NOT_DELETABLE', 'Admin and manager accounts cannot be deleted here');
  }

  // Service role: the avatars policy only lets a user delete their own files, and deleting an Auth user
  // is an Auth-admin operation. The target was already checked above with the caller's own client.
  const admin = createAdminClient(config);
  const { data: files, error: listError } = await admin.storage.from('avatars').list(id, { limit: 100 });
  if (listError) throw new AppError('INTERNAL_ERROR', 'Could not clean up the avatar files');
  if (files.length > 0) {
    const { error: removeError } = await admin.storage.from('avatars').remove(files.map((f) => `${id}/${f.name}`));
    if (removeError) throw new AppError('INTERNAL_ERROR', 'Could not clean up the avatar files');
  }

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    const internal = new AppError('INTERNAL_ERROR', 'The employee could not be deleted');
    internal.cause = error;
    throw internal;
  }
  return toEmployee(target);
}

/** Admin edits an employee's name and/or weekly target through the update_employee function (D-35). */
export async function updateEmployee(db: SupabaseClient, id: string, input: UpdateEmployeeInput): Promise<Employee> {
  const { data, error } = await db.rpc('update_employee', {
    p_id: id,
    p_name: input.name ?? null,
    p_weekly_target_hours: input.weeklyTargetHours ?? null,
  });
  if (error) throw fromPostgrest(error, 'EMPLOYEE_NOT_FOUND');
  return toEmployee(profileRowSchema.parse(data));
}
