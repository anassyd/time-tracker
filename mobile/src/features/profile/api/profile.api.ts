import { type Profile, profileResponseSchema } from '@time-tracker/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/features/auth/api/auth.api';
import { apiRequest } from '@/lib/api/client';

export interface AvatarFile {
  uri: string;
  name: string;
  type: string;
}

/** React Native's FormData accepts `{ uri, name, type }` file descriptors for multipart uploads. */
interface NativeFormData {
  append(name: string, value: AvatarFile): void;
}

export function uploadAvatar(file: AvatarFile): Promise<Profile> {
  const form = new FormData();
  (form as unknown as NativeFormData).append('file', file);
  return apiRequest('/auth/me/avatar', { method: 'PUT', body: form, schema: profileResponseSchema });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: uploadAvatar,
    onSuccess: (profile) => qc.setQueryData(authKeys.me, profile),
  });
}
