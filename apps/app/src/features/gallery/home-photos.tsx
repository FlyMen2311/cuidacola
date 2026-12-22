import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale, Rise } from '../../components/motion';
import { Picture } from '../../components/ui/picture';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import type { GalleryPhoto } from './use-gallery';
import { Viewer } from './viewer';

/** Up to this many under the first one, where there is room for them. */
const UNDER = 4;

/**
 * The home of the sitter at the top of their page (spec 020, D4): the first photo, edge to edge, and how
 * many there are. A desktop has room for some more under it. Each opens whole (spec 019).
 */
export function HomePhotos({ photos, name }: { photos: GalleryPhoto[]; name: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);
  const [first, ...rest] = photos;
  if (!first) return null;
  const total = photos.length;
  const hidden = total - 1 - UNDER;

  const tile = (index: number, label: (string | null)[], shape: string, over?: ReactNode) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label.filter(Boolean).join('. ')}
      onPress={() => setOpen(index)}
      className={`overflow-hidden bg-mist ${shape}`}
    >
      <Picture uri={photoUrl(photos[index]?.small ?? '')} first={index === 0} />
      {over}
    </PressableScale>
  );
  const described = (photo: GalleryPhoto, index: number) =>
    photo.caption ?? t('gallery.photoOf', { n: index + 1, total, name });

  return (
    <View>
      <Rise>
        {tile(
          0,
          [
            described(first, 0),
            total > 1 && first.caption ? t('gallery.position', { n: 1, total }) : null,
          ],
          'aspect-[4/3] w-full lg:aspect-[16/9]',
          total > 1 ? (
            // Over what the page covers of the photo.
            <View className="absolute right-4 bottom-10 rounded-full bg-surface px-3 py-1">
              <Text className="font-semibold text-ink text-sm">
                {t('gallery.position', { n: 1, total })}
              </Text>
            </View>
          ) : null,
        )}
      </Rise>
      {rest.length > 0 ? (
        <View className="hidden flex-row gap-2 bg-cream pt-2 pb-9 lg:flex">
          {Array.from({ length: UNDER }, (_, at) => rest[at]).map((photo, at) => {
            const more = at === UNDER - 1 && hidden > 0 ? hidden : 0;
            return (
              <Rise key={photo?.id ?? `empty-${at + 1}`} order={at + 1} className="flex-1">
                {photo
                  ? tile(
                      at + 1,
                      [described(photo, at + 1), more ? t('gallery.more', { count: more }) : null],
                      'aspect-square w-full rounded-control',
                      more ? (
                        <View className="absolute inset-0 items-center justify-center bg-ink/60">
                          <Text className="font-heading text-lg text-surface">{`+${more}`}</Text>
                        </View>
                      ) : null,
                    )
                  : null}
              </Rise>
            );
          })}
        </View>
      ) : null}
      {open === null ? null : (
        <Viewer photos={photos} name={name} start={open} onClose={() => setOpen(null)} />
      )}
    </View>
  );
}
