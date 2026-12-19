import { removePhoto } from '@cuidacola/api-client';
import Eye from 'lucide-react-native/icons/eye';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { choosePhoto, deletePhoto, photoUrl } from '../media/photo';
import type { Me } from './api';

/**
 * My photo, the way to change it and how the others see me (spec 020, D9). `beside` is for the column next
 * to the form on a desktop (spec 024, D6): the label goes above the card, and the name and the town have a
 * line each, as in a narrow column they would break anywhere.
 */
export function MyPhoto({
  photo,
  preview,
  reload,
  beside = false,
}: {
  photo: string | null;
  preview: NonNullable<Me['preview']>;
  reload: () => void;
  beside?: boolean;
}) {
  const { t } = useTranslation();
  const muted = useThemeColor('muted');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const change = async (how: () => Promise<string | null>) => {
    setBusy(true);
    setFailure(await how());
    await reload();
    setBusy(false);
  };

  const card = (
    <View className={`gap-3 rounded-card bg-surface shadow-card ${beside ? 'p-5' : 'p-4'}`}>
      <View className="flex-row items-center gap-4">
        <Avatar uri={photo && photoUrl(photo)} name={preview.firstName} />
        {beside ? (
          <View className="flex-1 gap-1">
            <Text variant="title">{`${preview.firstName} ${preview.lastInitial}.`}</Text>
            <Text className="text-sm">{preview.city}</Text>
          </View>
        ) : (
          <View className="flex-1 gap-1">
            <Text className="text-sm">{t('account.preview')}</Text>
            <Text variant="title">
              {`${preview.firstName} ${preview.lastInitial}. · ${preview.city}`}
            </Text>
          </View>
        )}
      </View>
      <Text className="text-sm">{t('account.privacy')}</Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-danger text-sm">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap gap-2">
        <View className="min-w-36 flex-1">
          <Button
            variant="soft"
            label={t(photo ? 'account.changePhoto' : 'account.addPhoto')}
            loading={busy}
            onPress={() => change(() => choosePhoto('/v1/me/photo'))}
          />
        </View>
        {photo ? (
          <View className="min-w-36 flex-1">
            <Button
              variant="ghost"
              label={t('account.removePhoto')}
              onPress={() => change(() => deletePhoto(removePhoto))}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
  if (!beside) return card;
  return (
    <View className="gap-2">
      <View className="min-h-6 flex-row items-center gap-2">
        <Eye size={16} color={muted} />
        <Text className="font-semibold text-sm">{t('account.preview')}</Text>
      </View>
      {card}
    </View>
  );
}
