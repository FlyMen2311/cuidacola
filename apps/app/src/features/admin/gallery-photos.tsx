import Check from 'lucide-react-native/icons/check';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import type { GalleryPhoto } from '../gallery/use-gallery';
import { Viewer } from '../gallery/viewer';
import { photoUrl } from '../media/photo';

/** A photo to look at: in a copy, `gone` when the sitter does not have it any more. */
export type Looked = GalleryPhoto & { gone?: boolean };

/** The gallery at one moment, with its descriptions, which are looked at too. Each one opens whole. */
export function GalleryAt({ photos, name }: { photos: Looked[]; name: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<number | null>(null);
  if (photos.length === 0) return null;
  return (
    <View className="gap-2">
      <Text variant="label">{t('admin.profiles.gallery', { count: photos.length })}</Text>
      <View className="flex-row flex-wrap gap-3">
        {photos.map((photo, index) => (
          <View key={photo.id} className="w-24 gap-1">
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={t('admin.profiles.openPhoto', {
                n: index + 1,
                total: photos.length,
              })}
              onPress={() => setOpen(index)}
              className="overflow-hidden rounded-control bg-mist"
            >
              <Image
                source={{ uri: photoUrl(photo.small) }}
                className="h-24 w-24"
                resizeMode="cover"
                aria-hidden
              />
            </PressableScale>
            {photo.gone ? (
              <Text className="font-semibold text-ink text-sm">{t('admin.profiles.gone')}</Text>
            ) : null}
            {photo.caption ? <Text className="text-ink text-sm">{photo.caption}</Text> : null}
          </View>
        ))}
      </View>
      {open === null ? null : (
        <Viewer photos={photos} name={name} start={open} onClose={() => setOpen(null)} />
      )}
    </View>
  );
}

/** Which photos of the gallery go. */
export function PhotoPicker({
  label,
  photos,
  value,
  onChange,
}: {
  label: string;
  photos: GalleryPhoto[];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const { t } = useTranslation();
  const surface = useThemeColor('surface');
  return (
    <View className="gap-2">
      <Text variant="label">{label}</Text>
      <View role="group" aria-label={label} className="flex-row flex-wrap gap-3">
        {photos.map((photo, index) => {
          const chosen = value.includes(photo.id);
          const name = t('gallery.photo', { n: index + 1, total: photos.length });
          return (
            <PressableScale
              key={photo.id}
              accessibilityRole="checkbox"
              accessibilityLabel={photo.caption ? `${name}. ${photo.caption}` : name}
              accessibilityState={{ checked: chosen }}
              aria-checked={chosen}
              onPress={() =>
                onChange(chosen ? value.filter((one) => one !== photo.id) : [...value, photo.id])
              }
              className={`overflow-hidden rounded-control border-4 ${
                chosen ? 'border-danger' : 'border-line'
              }`}
            >
              <Image
                source={{ uri: photoUrl(photo.small) }}
                className="h-24 w-24"
                resizeMode="cover"
                aria-hidden
              />
              {chosen ? (
                <View className="absolute top-1 right-1 h-6 w-6 items-center justify-center rounded-full bg-danger">
                  <Check size={16} color={surface} />
                </View>
              ) : null}
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
