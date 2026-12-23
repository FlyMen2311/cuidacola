import {
  arrangeGallery,
  type MyGalleryResponse,
  myGallery,
  removeGalleryPhoto,
} from '@cuidacola/api-client';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { sendPhoto } from '../media/send-photo';
import { API_URL, request } from '../profile/api';
import { lighten } from './lighten';
import {
  canRetry,
  failureOf,
  moved,
  type Picked,
  queued,
  retried,
  sendAll,
  type Upload,
  type UploadFailure,
  withCaption,
} from './uploads';

export type GalleryPhoto = MyGalleryResponse['photos'][number];

/** Null until it is loaded, or when it could not be. */
export type MyGallery = MyGalleryResponse | null;

/** Read again every time the screen comes back into view. */
export function useMyGallery() {
  const [gallery, setGallery] = useState<MyGalleryResponse | null>(null);
  const [unread, setUnread] = useState<'offline' | 'unknown' | null>(null);

  const reload = useCallback(async () => {
    const read = await request(() => myGallery());
    if ('failure' in read) return setUnread(read.failure);
    setUnread(null);
    setGallery(read.data);
  }, []);
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );
  return { gallery, setGallery, unread, reload };
}

async function choose(room: number): Promise<Picked[]> {
  const chosen = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    orderedSelection: true,
    // Where the phone can, it does not let them choose more than fit. A browser cannot.
    selectionLimit: room,
    quality: 0.8,
  });
  const at = Date.now();
  return (chosen.assets ?? []).map((one, index) => ({
    key: `${at}-${index}`,
    uri: one.uri,
    mimeType: one.mimeType ?? 'image/jpeg',
    name: one.fileName ?? undefined,
  }));
}

/** My gallery and everything that can be done with it. One thing at a time: `busy` says so. */
export function useGalleryEditor() {
  const { gallery, setGallery, unread, reload } = useMyGallery();
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);

  const photos = gallery?.photos ?? [];
  const room = gallery ? gallery.max - photos.length : 0;

  /**
   * Two quick taps would send two lists, and the second one would be out of date. Says whether it
   * went well.
   */
  const alone = async (action: () => Promise<string | null>): Promise<boolean> => {
    if (working.current) return false;
    working.current = true;
    setBusy(true);
    setFailure(null);
    try {
      const failed = await action();
      setFailure(failed);
      return failed === null;
    } catch {
      setFailure('unknown');
      return false;
    } finally {
      working.current = false;
      setBusy(false);
    }
  };

  const show = (change: (now: GalleryPhoto[]) => GalleryPhoto[]) =>
    setGallery((now) => now && { ...now, photos: change(now.photos) });

  const send = async ({ uri, mimeType }: Upload): Promise<UploadFailure | null> => {
    try {
      const light = await lighten(uri, mimeType);
      const response = await sendPhoto(
        `${API_URL}/v1/me/gallery`,
        light.uri,
        light.mimeType,
        'POST',
      ).finally(light.release);
      const body = await response.json().catch(() => null);
      if (response.status !== 201) {
        return failureOf(response.status, (body as { detail?: string } | null)?.detail);
      }
      show((now) => [...now, body as GalleryPhoto]);
      return null;
    } catch {
      return 'offline';
    }
  };

  const sendList = async (list: Upload[]) => {
    setUploads(list);
    await sendAll(list, send, setUploads);
    // Each one says in the list why it failed.
    return null;
  };

  const arrange = (next: GalleryPhoto[]) =>
    alone(async () => {
      const before = photos;
      // Seen at once; if it cannot be kept, it goes back.
      show(() => next);
      const { response } = await arrangeGallery({
        body: next.map(({ id, caption }) => ({ id, caption })),
      }).catch(() => ({ response: undefined }));
      if (response?.ok) return null;
      show(() => before);
      if (response?.status === 409) {
        await reload();
        return 'galleryChanged';
      }
      return response ? 'unknown' : 'offline';
    });

  return {
    gallery,
    unread,
    reload,
    uploads,
    failure,
    busy,
    room,
    canRetry: room > 0 && uploads.some(canRetry),
    add: () =>
      alone(async () => {
        const picked = await choose(room);
        return picked.length > 0 ? sendList(queued(picked, room)) : null;
      }),
    retry: () => alone(() => sendList(retried(uploads, room))),
    forget: () => setUploads([]),
    move: (id: string, by: number) => arrange(moved(photos, id, by)),
    describe: (id: string, caption: string) => arrange(withCaption(photos, id, caption)),
    remove: (id: string) =>
      alone(async () => {
        const { response } = await removeGalleryPhoto({ path: { id } }).catch(() => ({
          response: undefined,
        }));
        // 404: it was already gone, taken out from another tab.
        if (!response) return 'offline';
        if (!response.ok && response.status !== 404) return 'unknown';
        show((now) => now.filter((one) => one.id !== id));
        return null;
      }),
  };
}
