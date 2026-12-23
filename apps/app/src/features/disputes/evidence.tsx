import { removeEvidence } from '@cuidacola/api-client';
import X from 'lucide-react-native/icons/x';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Linking, View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { choosePhoto, deletePhoto, type PhotoFailure, photoUrl } from '../media/photo';

export interface EvidencePicture {
  id: string;
  url: string;
  /** Whose it is, when the person looking cannot tell by themselves. */
  caption?: string;
  byMe?: boolean;
}

const SIZE = 96;

/** The pictures of a dispute as small squares; one opens at full size. */
export function EvidenceGallery({
  pictures,
  onRemove,
}: {
  pictures: EvidencePicture[];
  /** Given only for the pictures the person may take out. */
  onRemove?: (id: string) => void;
}) {
  const { t } = useTranslation();
  const ink = useThemeColor('ink');

  return (
    <View className="flex-row flex-wrap gap-3">
      {pictures.map((picture, index) => (
        <View key={picture.id} style={{ width: SIZE, height: SIZE }}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={picture.caption ?? t('disputes.evidence.open', { n: index + 1 })}
            onPress={() => Linking.openURL(photoUrl(picture.url))}
            className="overflow-hidden rounded-control bg-mist"
          >
            <Image
              source={{ uri: photoUrl(picture.url) }}
              style={{ width: SIZE, height: SIZE }}
              resizeMode="cover"
            />
          </PressableScale>
          {onRemove && picture.byMe ? (
            <View className="absolute -top-2 -right-2">
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('disputes.evidence.remove')}
                hitSlop={8}
                onPress={() => onRemove(picture.id)}
                className="h-8 w-8 items-center justify-center rounded-full bg-surface shadow-card"
              >
                <X size={16} color={ink} />
              </PressableScale>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

/**
 * What each side adds to a dispute to show what happened (spec 010, FR-007): the pictures so far, and
 * a button to add more while that is allowed and the limit has not been reached.
 */
export function Evidence({
  bookingId,
  pictures,
  limit,
  canChange,
  onChanged,
}: {
  bookingId: string;
  pictures: (EvidencePicture & { byMe: boolean })[];
  limit: number;
  canChange: boolean;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<PhotoFailure | null>(null);
  const mine = pictures.filter((one) => one.byMe).length;

  // Nobody has added anything and nobody can: there is nothing to say.
  if (!canChange && pictures.length === 0) return null;

  const change = async (action: () => Promise<PhotoFailure | null>) => {
    setBusy(true);
    setFailure(await action());
    setBusy(false);
    onChanged();
  };

  return (
    <View className="gap-2">
      <Text className="font-semibold text-ink">{t('disputes.evidence.title')}</Text>
      {canChange ? (
        <Text className="text-sm">{t('disputes.evidence.hint', { count: limit })}</Text>
      ) : null}
      {pictures.length === 0 ? (
        <Text className="text-sm">{t('disputes.evidence.none')}</Text>
      ) : (
        <EvidenceGallery
          pictures={pictures}
          onRemove={
            canChange
              ? (photoId) =>
                  change(() =>
                    deletePhoto(() => removeEvidence({ path: { id: bookingId, photoId } })),
                  )
              : undefined
          }
        />
      )}
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      {canChange && mine < limit ? (
        <Actions
          primary={
            <Button
              variant="soft"
              label={t(busy ? 'disputes.evidence.adding' : 'disputes.evidence.add')}
              loading={busy}
              onPress={() =>
                change(() =>
                  choosePhoto(`/v1/me/bookings/${bookingId}/dispute/photos`, { evidence: true }),
                )
              }
            />
          }
        />
      ) : null}
    </View>
  );
}
