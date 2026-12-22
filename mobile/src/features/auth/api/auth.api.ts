import {
  type AuthSession,
  authSessionResponseSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type MessageResponse,
  messageResponseSchema,
  type Profile,
  profileResponseSchema,
  type RegisterInput,
  type RegisterResponse,
  registerResponseSchema,
} from '@time-tracker/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiRequest } from '@/lib/api/client';

import { useAuthStore } from '../store/auth.store';

export const authKeys = { me: ['auth', 'me'] as const };

export function login(input: LoginInput): Promise<AuthSession> {
  return apiRequest('/auth/login', { method: 'POST', body: input, schema: authSessionResponseSchema, isPublic: true });
}

export function register(input: RegisterInput): Promise<RegisterResponse> {
  return apiRequest('/auth/register', { method: 'POST', body: input, schema: registerResponseSchema, isPublic: true });
}

export function forgotPassword(input: ForgotPasswordInput): Promise<MessageResponse> {
  return apiRequest('/auth/forgot-password', {
    method: 'POST',
    body: input,
    schema: messageResponseSchema,
    isPublic: true,
  });
}

export function fetchMe(): Promise<Profile> {
  return apiRequest('/auth/me', { schema: profileResponseSchema });
}

export function useLogin() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation({
    mutationFn: login,
    onSuccess: async (session) => {
      await signIn(session);
    },
  });
}

export function useRegister() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation({
    mutationFn: register,
    onSuccess: async (result) => {
      if (result.session) await signIn(result.session);
    },
  });
}

export function useForgotPassword() {
  return useMutation({ mutationFn: forgotPassword });
}

/** Current profile; seeded from the login response so the UI renders instantly. */
export function useMe() {
  const initial = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchMe,
    initialData: initial ?? undefined,
    initialDataUpdatedAt: 0,
  });
}

export function useSetMe(): (profile: Profile) => void {
  const qc = useQueryClient();
  return (profile) => qc.setQueryData(authKeys.me, profile);
}
