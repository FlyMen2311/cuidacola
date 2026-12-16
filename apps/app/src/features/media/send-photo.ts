import { fetch } from 'expo/fetch';
import { File } from 'expo-file-system';

import { sessionCookie } from '../auth/client';

/** On a phone the picked picture is a file on disk, sent as it is. */
export async function sendPhoto(
  url: string,
  uri: string,
  mimeType: string,
  method: 'PUT' | 'POST' = 'PUT',
): Promise<{ status: number; json(): Promise<unknown> }> {
  const cookie = await sessionCookie();
  return fetch(url, {
    method,
    headers: { 'content-type': mimeType, ...(cookie ? { cookie } : {}) },
    credentials: 'omit',
    body: new File(uri),
  });
}
