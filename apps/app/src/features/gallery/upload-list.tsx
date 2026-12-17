import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Image, View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import type { Upload } from './uploads';

/** How each chosen photo is doing, and why the ones that failed did. */
export function UploadList({
  uploads,
  busy,
  onRetry,
  onForget,
}: {
  uploads: Upload[];
  busy: boolean;
  /** Given only when trying again may help. */
  onRetry?: () => void;
  onForget: () => void;
}) {
  const { t } = useTranslation();
  const spinner = useThemeColor('forest');
  if (uploads.length === 0) return null;

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      {uploads.map(({ key, uri, name, state, failure }, index) => (
        <View key={key} className="flex-row items-center gap-3">
          <Image
            source={{ uri }}
            className="h-12 w-12 rounded-control bg-mist"
            resizeMode="cover"
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
          <View className="flex-1">
            <Text numberOfLines={1} className="font-semibold text-sm text-ink">
              {name ?? t('gallery.upload.unnamed', { n: index + 1 })}
            </Text>
            <Text
              accessibilityRole={failure ? 'alert' : undefined}
              className={`text-sm ${failure ? 'text-danger' : ''}`}
            >
              {failure ? t(`gallery.failed.${failure}`) : t(`gallery.upload.${state}`)}
            </Text>
          </View>
          {state === 'sending' ? <ActivityIndicator color={spinner} /> : null}
        </View>
      ))}
      {busy ? null : (
        <View className="gap-2">
          {onRetry ? (
            <Button variant="soft" label={t('gallery.upload.retry')} onPress={onRetry} />
          ) : null}
          <Button variant="ghost" label={t('gallery.upload.forget')} onPress={onForget} />
        </View>
      )}
    </View>
  );
}
