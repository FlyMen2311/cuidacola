import * as ImagePicker from 'expo-image-picker';

import { API_URL } from '../profile/api';
import { sendPhoto } from './send-photo';

export const photoUrl = (path: string) => `${API_URL}${path}`;

/** The translation key of what went wrong. */
export type PhotoFailure =
  | 'photoTooBig'
  | 'photoUnreadable'
  | 'photoRefused'
  | 'offline'
  | 'unknown';

const failures: Record<number, PhotoFailure> = {
  413: 'photoTooBig',
  422: 'photoUnreadable',
  409: 'photoRefused',
};

interface Options {
  /** A picture that proves something is added with POST and keeps its whole frame. */
  evidence?: boolean;
}

/**
 * Lets the person choose a picture and sends it to `path`.
 * Null when all went well or they backed out.
 */
export async function choosePhoto(
  path: string,
  { evidence = false }: Options = {},
): Promise<PhotoFailure | null> {
  try {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      // The phone's own cropper, so people frame the face before it is made square. Evidence is
      // not cropped: what matters is whatever the picture shows.
      allowsEditing: !evidence,
      ...(evidence ? {} : { aspect: [1, 1] as [number, number] }),
      quality: 0.8,
    });
    const picture = picked.assets?.[0];
    if (picked.canceled || !picture) return null;

    const status = await sendPhoto(
      `${API_URL}${path}`,
      picture.uri,
      picture.mimeType ?? 'image/jpeg',
      evidence ? 'POST' : 'PUT',
    );
    return status === 200 || status === 201 ? null : (failures[status] ?? 'unknown');
  } catch {
    return 'offline';
  }
}

export async function deletePhoto(
  remove: () => Promise<{ response?: Response }>,
): Promise<PhotoFailure | null> {
  try {
    const { response } = await remove();
    if (!response) return 'offline';
    return response.ok ? null : 'unknown';
  } catch {
    return 'offline';
  }
}
