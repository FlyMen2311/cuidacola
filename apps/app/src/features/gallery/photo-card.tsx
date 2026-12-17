import ArrowDown from 'lucide-react-native/icons/arrow-down';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import Trash from 'lucide-react-native/icons/trash-2';
import { type ComponentType, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { photoUrl } from '../media/photo';
import type { GalleryPhoto } from './use-gallery';

const MAX_CAPTION = 100;

export const controlId = (what: 'before' | 'after' | 'remove', id: string) =>
  `gallery-${what}-${id}`;

function Control({
  nativeID,
  label,
  name,
  icon: Icon,
  danger,
  disabled,
  onPress,
}: {
  nativeID: string;
  label: string;
  /** The label and which photo it is for: there are as many of each button as photos. */
  name: string;
  icon: ComponentType<{ size: number; color: string }>;
  danger?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const color = useThemeColor(danger ? 'danger' : 'forest');
  return (
    <PressableScale
      nativeID={nativeID}
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`min-h-11 flex-row items-center gap-1 rounded-full px-3 ${
        danger ? 'hover:bg-coral-soft' : 'bg-forest-soft hover:bg-mist'
      } ${disabled ? 'opacity-40' : ''}`}
    >
      <Icon size={16} color={color} />
      <Text className={`font-semibold text-sm ${danger ? 'text-danger' : 'text-forest'}`}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** One photo of my gallery: its place, its description and how to take it out. */
export function PhotoCard({
  photo,
  index,
  total,
  busy,
  onMove,
  onDescribe,
  onRemove,
}: {
  photo: GalleryPhoto;
  index: number;
  total: number;
  busy: boolean;
  onMove: (by: -1 | 1) => void;
  onDescribe: (caption: string) => void;
  onRemove: () => void;
}) {
  const { t } = useTranslation();
  const [caption, setCaption] = useState(photo.caption ?? '');
  const [confirming, setConfirming] = useState(false);
  const n = index + 1;
  const changed = caption.trim() !== (photo.caption ?? '');

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <View className="flex-row gap-4">
        <Image
          source={{ uri: photoUrl(photo.small) }}
          accessibilityLabel={photo.caption ?? t('gallery.photo', { n, total })}
          className="h-24 w-24 rounded-control bg-mist"
          resizeMode="cover"
        />
        <View className="flex-1 gap-1">
          <Text className="font-semibold text-ink">{t('gallery.photo', { n, total })}</Text>
          {index === 0 ? <Badge tone="sun" label={t('gallery.first')} /> : null}
          {/* It stays while it asks to confirm, so the focus of the keyboard is not lost. */}
          <View className="-ml-3 flex-row">
            <Control
              nativeID={controlId('remove', photo.id)}
              icon={Trash}
              label={t('gallery.remove')}
              name={t('gallery.removeOf', { n })}
              danger
              disabled={busy}
              onPress={() => setConfirming(true)}
            />
          </View>
        </View>
      </View>
      <View className="gap-2">
        <Text variant="label">{t('gallery.caption')}</Text>
        <Field
          accessibilityLabel={t('gallery.captionOf', { n })}
          value={caption}
          onChangeText={setCaption}
          maxLength={MAX_CAPTION}
          onSubmitEditing={() => (changed ? onDescribe(caption) : undefined)}
        />
        {changed ? (
          <Button
            variant="soft"
            label={t('gallery.saveCaption')}
            loading={busy}
            onPress={() => onDescribe(caption)}
          />
        ) : null}
      </View>
      {confirming ? (
        <View className="gap-2">
          <Button
            variant="danger"
            label={t('gallery.confirmRemove')}
            loading={busy}
            onPress={onRemove}
          />
          <Button variant="ghost" label={t('data.cancel')} onPress={() => setConfirming(false)} />
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-2">
          <Control
            nativeID={controlId('before', photo.id)}
            icon={ArrowUp}
            label={t('gallery.before')}
            name={t('gallery.beforeOf', { n })}
            disabled={busy || index === 0}
            onPress={() => onMove(-1)}
          />
          <Control
            nativeID={controlId('after', photo.id)}
            icon={ArrowDown}
            label={t('gallery.after')}
            name={t('gallery.afterOf', { n })}
            disabled={busy || index === total - 1}
            onPress={() => onMove(1)}
          />
        </View>
      )}
    </View>
  );
}
