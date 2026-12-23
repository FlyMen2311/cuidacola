import Camera from 'lucide-react-native/icons/camera';
import ImagePlus from 'lucide-react-native/icons/image-plus';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, View } from 'react-native';

import { Movable, PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { photoUrl } from '../media/photo';
import { tileId } from './photo-grid';
import type { GalleryPhoto } from './use-gallery';

/**
 * All the places for photos at once, on a desktop (spec 024, D11): four columns, the first place twice as
 * large, as the first photo is the one most seen. The next free place is where to choose more; the rest wait,
 * drawn and hidden from screen readers, which hear how many are left.
 */
export function PhotoSlots({
  photos,
  max,
  busy,
  onAdd,
  onOpen,
}: {
  photos: GalleryPhoto[];
  max: number;
  busy: boolean;
  onAdd: () => void;
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const forest = useThemeColor('forest');
  const line = useThemeColor('line');

  return (
    <View className="grid grid-cols-4 gap-3">
      {places(max).map(({ index, key }) => {
        const photo = photos[index];
        const big = index === 0;
        const place = `${big ? 'col-span-2 row-span-2' : ''} aspect-square`;
        if (photo) {
          const name = t('gallery.photo', { n: index + 1, total: photos.length });
          return (
            <View key={photo.id} testID="gallery-slot" className={place}>
              <Movable className="h-full">
                <PressableScale
                  nativeID={tileId(photo.id)}
                  accessibilityRole="button"
                  accessibilityLabel={photo.caption ? `${name}: ${photo.caption}` : name}
                  aria-haspopup="dialog"
                  onPress={() => onOpen(photo.id)}
                  wrapperClassName="h-full"
                  className="h-full overflow-hidden rounded-card bg-mist"
                >
                  <Image
                    source={{ uri: photoUrl(big ? photo.photo : photo.small) }}
                    accessible={false}
                    aria-hidden
                    className="h-full w-full"
                    resizeMode="cover"
                  />
                  <View className="absolute bottom-2 left-2 h-7 min-w-7 items-center justify-center rounded-full bg-surface px-2">
                    <Text className="font-semibold text-ink text-sm">{index + 1}</Text>
                  </View>
                </PressableScale>
              </Movable>
            </View>
          );
        }
        if (index === photos.length) {
          return (
            <View key="choose" testID="gallery-slot" className={place}>
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('gallery.add')}
                accessibilityState={{ busy }}
                disabled={busy}
                onPress={onAdd}
                wrapperClassName="h-full"
                className="h-full items-center justify-center gap-3 rounded-card border-2 border-forest border-dashed bg-forest-soft p-4 hover:bg-mist"
              >
                {busy ? (
                  <ActivityIndicator color={forest} />
                ) : (
                  <View className="h-14 w-14 items-center justify-center rounded-full bg-surface">
                    <ImagePlus size={26} color={forest} />
                  </View>
                )}
                <Text className="text-center font-heading text-forest">{t('gallery.add')}</Text>
              </PressableScale>
            </View>
          );
        }
        return (
          <View
            key={key}
            testID="gallery-slot"
            aria-hidden
            className={`${place} items-center justify-center rounded-card border-2 border-line/40 border-dashed`}
          >
            <Camera size={22} color={line} />
          </View>
        );
      })}
    </View>
  );
}

/** The places of the grid, each with its own name: they are fixed, and none moves to another. */
const places = (max: number) =>
  Array.from({ length: max }, (_, index) => ({ index, key: `place-${index + 1}` }));
