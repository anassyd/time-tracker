import { AVATAR_MAX_BYTES, AVATAR_MIME_TYPES } from '@time-tracker/shared';
import * as ImagePicker from 'expo-image-picker';

import { showToast } from '@/components/ui';
import { useT } from '@/i18n';
import { isApiError } from '@/lib/api/errors';
import { logger } from '@/lib/logger';

import { useUploadAvatar } from '../api/profile.api';

type AvatarMime = (typeof AVATAR_MIME_TYPES)[number];

function isAllowedMime(value: string | undefined): value is AvatarMime {
  return AVATAR_MIME_TYPES.some((m) => m === value);
}

const EXTENSIONS: Readonly<Record<AvatarMime, string>> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** Pick a square photo from the library and upload it (PUT /auth/me/avatar, G-11). */
export function useAvatarPicker() {
  const t = useT();
  const upload = useUploadAvatar();

  const pick = async (): Promise<void> => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast(t('profile.photoPermission'), 'info');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      const asset = result.canceled ? undefined : result.assets[0];
      if (!asset) return;
      if (asset.fileSize !== undefined && asset.fileSize > AVATAR_MAX_BYTES) {
        showToast(t('profile.photoTooLarge'), 'error');
        return;
      }
      // The editor re-encodes to JPEG on most platforms; fall back to JPEG when the type is unknown.
      const type: AvatarMime = isAllowedMime(asset.mimeType) ? asset.mimeType : 'image/jpeg';
      upload.mutate(
        { uri: asset.uri, name: `avatar.${EXTENSIONS[type]}`, type },
        {
          onSuccess: () => showToast(t('profile.photoUpdated'), 'success'),
          onError: (error) =>
            showToast(
              isApiError(error) && error.code === 'PAYLOAD_TOO_LARGE' ? t('profile.photoTooLarge') : t('profile.photoFailed'),
              'error',
            ),
        },
      );
    } catch (error: unknown) {
      logger.warn('Avatar picker failed', error);
      showToast(t('profile.photoFailed'), 'error');
    }
  };

  return { pick, isUploading: upload.isPending };
}
