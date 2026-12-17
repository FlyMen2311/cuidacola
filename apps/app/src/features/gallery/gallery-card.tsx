import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import { useMyGallery } from './use-gallery';

/** In my offer: the photos of my home, how many more fit and the way to change them (spec 019). */
export function GalleryCard() {
  const { t } = useTranslation();
  const router = useRouter();
  const { gallery } = useMyGallery();
  const photos = gallery?.photos ?? [];
  const left = gallery ? gallery.max - photos.length : 0;

  return (
    <View className="gap-3 rounded-card bg-surface p-5 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {t('gallery.title')}
      </Text>
      <Text>{t('gallery.ideas')}</Text>
      {photos.length > 0 ? (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={t('gallery.count', { count: photos.length })}
          className="flex-row flex-wrap gap-2"
        >
          {photos.map((photo) => (
            <Image
              key={photo.id}
              source={{ uri: photoUrl(photo.small) }}
              className="h-16 w-16 rounded-control bg-mist"
              resizeMode="cover"
            />
          ))}
        </View>
      ) : null}
      {gallery ? (
        <Text className="text-sm text-ink">
          {left > 0 ? t('gallery.left', { count: left }) : t('gallery.full', { max: gallery.max })}
        </Text>
      ) : null}
      <Button
        variant="soft"
        label={t(photos.length > 0 ? 'gallery.change' : 'gallery.start')}
        onPress={() => router.push('/gallery')}
      />
    </View>
  );
}
