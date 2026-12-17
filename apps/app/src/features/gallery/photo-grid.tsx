import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { Movable, PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import type { GalleryPhoto } from './use-gallery';

export const tileId = (id: string) => `gallery-photo-${id}`;

/** All my photos at once, in their order (spec 020, D11). Touching one opens what can be done with it. */
export function PhotoGrid({
  photos,
  onOpen,
}: {
  photos: GalleryPhoto[];
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();

  return (
    <View className="-m-1 flex-row flex-wrap">
      {photos.map((photo, index) => {
        const place = t('gallery.photo', { n: index + 1, total: photos.length });
        return (
          <Movable key={photo.id} className="w-1/3 p-1 lg:w-1/4">
            <PressableScale
              nativeID={tileId(photo.id)}
              accessibilityRole="button"
              accessibilityLabel={photo.caption ? `${place}: ${photo.caption}` : place}
              aria-haspopup="dialog"
              onPress={() => onOpen(photo.id)}
              className="aspect-square overflow-hidden rounded-control bg-mist"
            >
              <Image
                source={{ uri: photoUrl(photo.small) }}
                accessible={false}
                aria-hidden
                className="h-full w-full"
                resizeMode="cover"
              />
              <View className="absolute bottom-1 left-1 h-6 min-w-6 items-center justify-center rounded-full bg-surface px-1">
                <Text className="font-semibold text-ink text-sm">{index + 1}</Text>
              </View>
            </PressableScale>
          </Movable>
        );
      })}
    </View>
  );
}
