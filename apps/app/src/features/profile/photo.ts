import { removePhoto } from '@cuidacola/api-client';
import * as ImagePicker from 'expo-image-picker';

import { API_URL } from './api';
import { sendPhoto } from './send-photo';

export const photoUrl = (path: string) => `${API_URL}${path}`;

/** The translation key of what went wrong. */
export type PhotoFailure = 'photoTooBig' | 'photoUnreadable' | 'offline' | 'unknown';

const failures: Record<number, PhotoFailure> = { 413: 'photoTooBig', 422: 'photoUnreadable' };

/** Lets the person choose a picture and saves it. Null when all went well or they backed out. */
export async function choosePhoto(): Promise<PhotoFailure | null> {
  try {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      // The phone's own cropper, so people frame their face before it is made square.
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    const picture = picked.assets?.[0];
    if (picked.canceled || !picture) return null;

    const status = await sendPhoto(
      `${API_URL}/v1/me/photo`,
      picture.uri,
      picture.mimeType ?? 'image/jpeg',
    );
    return status === 200 ? null : (failures[status] ?? 'unknown');
  } catch {
    return 'offline';
  }
}

export async function deletePhoto(): Promise<PhotoFailure | null> {
  try {
    const { response } = await removePhoto();
    if (!response) return 'offline';
    return response.ok ? null : 'unknown';
  } catch {
    return 'offline';
  }
}
