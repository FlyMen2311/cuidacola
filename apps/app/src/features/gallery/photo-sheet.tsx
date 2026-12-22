import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ArrowRight from 'lucide-react-native/icons/arrow-right';
import Star from 'lucide-react-native/icons/star';
import Trash from 'lucide-react-native/icons/trash-2';
import { type ComponentType, type Ref, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View, type ViewInstance } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Question, useAsked } from '../../components/ui/question';
import { Sheet } from '../../components/ui/sheet';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { photoUrl } from '../media/photo';
import type { GalleryPhoto } from './use-gallery';

const MAX_CAPTION = 100;

function Control({
  ref,
  label,
  icon: Icon,
  danger,
  disabled,
  onPress,
}: {
  ref?: Ref<ViewInstance>;
  label: string;
  icon: ComponentType<{ size: number; color: string }>;
  danger?: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const color = useThemeColor(danger ? 'danger' : 'forest');
  return (
    <PressableScale
      ref={ref}
      accessibilityRole="button"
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

/** What can be done with one photo: move it, describe it and take it out. It stays open meanwhile. */
export function PhotoSheet({
  photo,
  index,
  total,
  busy,
  failure,
  onMove,
  onDescribe,
  onRemove,
  onClose,
}: {
  photo: GalleryPhoto;
  index: number;
  total: number;
  busy: boolean;
  /** Said here too: the page that says it is under the sheet. */
  failure: string | null;
  onMove: (by: number) => void;
  onDescribe: (caption: string) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [caption, setCaption] = useState(photo.caption ?? '');
  const [confirming, setConfirming] = useState(false);
  const { question, back } = useAsked(confirming);
  const place = t('gallery.photo', { n: index + 1, total });
  const changed = caption.trim() !== (photo.caption ?? '');

  // A touch outside is easy to make: it does not throw away what was written.
  const close = () => {
    if (changed) onDescribe(caption);
    onClose();
  };

  return (
    <Sheet label={place} onClose={close}>
      <View className="gap-4 px-3 pb-2">
        <Image
          source={{ uri: photoUrl(photo.small) }}
          accessibilityLabel={photo.caption ?? place}
          className="h-44 w-full rounded-control bg-mist"
          resizeMode="cover"
        />
        <View className="min-h-7 flex-row flex-wrap items-center gap-2">
          <Text accessibilityLiveRegion="polite" variant="title">
            {place}
          </Text>
          {index === 0 ? <Badge tone="sun" label={t('gallery.first')} /> : null}
        </View>
        {failure ? (
          <Text accessibilityRole="alert" className="text-danger text-sm">
            {t([`gallery.failed.${failure}`, 'errors.unknown'])}
          </Text>
        ) : null}
        <View className="flex-row flex-wrap gap-2">
          <Control
            icon={ArrowLeft}
            label={t('gallery.before')}
            disabled={busy || index === 0}
            onPress={() => onMove(-1)}
          />
          <Control
            icon={ArrowRight}
            label={t('gallery.after')}
            disabled={busy || index === total - 1}
            onPress={() => onMove(1)}
          />
          <Control
            icon={Star}
            label={t('gallery.makeFirst')}
            disabled={busy || index === 0}
            onPress={() => onMove(-index)}
          />
        </View>
        <View className="gap-2">
          <Text variant="label">{t('gallery.caption')}</Text>
          <Field
            accessibilityLabel={t('gallery.caption')}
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
          <Question ref={question} label={t('gallery.remove')}>
            <Button
              variant="danger"
              label={t('gallery.confirmRemove')}
              loading={busy}
              onPress={onRemove}
            />
            <Button variant="ghost" label={t('data.cancel')} onPress={() => setConfirming(false)} />
          </Question>
        ) : (
          <View className="-ml-3 flex-row">
            <Control
              ref={back}
              icon={Trash}
              label={t('gallery.remove')}
              danger
              disabled={busy}
              onPress={() => setConfirming(true)}
            />
          </View>
        )}
      </View>
    </Sheet>
  );
}
