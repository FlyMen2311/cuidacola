import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import type { GalleryPhoto } from './use-gallery';
import { Viewer } from './viewer';

/** The first one large and up to this many under it. */
const UNDER = 4;

/** In the public page: the home of the sitter, all cropped alike; each opens whole (spec 019). */
export function HomePhotos({ photos, name }: { photos: GalleryPhoto[]; name: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);
  const [first, ...rest] = photos;
  // No gallery, no gap: nothing that makes the sitter look bad.
  if (!first) return null;
  const hidden = photos.length - 1 - UNDER;

  const tile = (photo: GalleryPhoto, index: number, shape: string, more = 0) => (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[
        photo.caption ?? t('gallery.photoOf', { n: index + 1, total: photos.length, name }),
        more > 0 ? t('gallery.more', { count: more }) : null,
      ]
        .filter(Boolean)
        .join('. ')}
      onPress={() => setOpen(index)}
      className={`overflow-hidden bg-mist ${shape}`}
    >
      <Image
        source={{ uri: photoUrl(photo.small) }}
        className="h-full w-full"
        resizeMode="cover"
        aria-hidden
      />
      {more > 0 ? (
        <View className="absolute inset-0 items-center justify-center bg-ink/60">
          <Text className="font-heading text-lg text-surface">{`+${more}`}</Text>
        </View>
      ) : null}
    </PressableScale>
  );

  return (
    <View className="gap-2">
      <Text variant="title" accessibilityRole="header">
        {t('gallery.home')}
      </Text>
      {tile(first, 0, 'aspect-[4/3] w-full rounded-card lg:aspect-[16/9]')}
      {rest.length > 0 ? (
        <View className="flex-row gap-2">
          {Array.from({ length: UNDER }, (_, at) => rest[at]).map((photo, at) => (
            <View key={photo?.id ?? `empty-${at + 1}`} className="flex-1">
              {photo
                ? tile(
                    photo,
                    at + 1,
                    'aspect-square w-full rounded-control',
                    at === UNDER - 1 ? hidden : 0,
                  )
                : null}
            </View>
          ))}
        </View>
      ) : null}
      {open === null ? null : (
        <Viewer photos={photos} name={name} start={open} onClose={() => setOpen(null)} />
      )}
    </View>
  );
}
