import { useRouter } from 'expo-router';
import MapPin from 'lucide-react-native/icons/map-pin';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { PressableScale } from '../../components/motion';
import { ErrorState, Loading } from '../../components/states';
import { Actions } from '../../components/ui/actions';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { photoUrl } from '../media/photo';
import { RatingTag } from '../reviews/stars';
import { euros } from '../sitter/money';
import { type Booking, readSubstitutes } from './api';
import { replacementLink } from './prefill';

type Found = Extract<Awaited<ReturnType<typeof readSubstitutes>>, { data: unknown }>['data'];

/** After the sitter cancels: who can take the same days, with the price, so the owner is not left alone (spec 016). */
export function SubstitutesSection({
  booking,
  onAnswer,
}: {
  booking: Booking;
  /** It is known who can, or that it could not be known: from here on it takes the room that it takes. */
  onAnswer: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const muted = useThemeColor('forest');
  const [found, setFound] = useState<Found | 'failed' | null>(null);
  const data = found && found !== 'failed' ? found : null;
  const list = data?.substitutes ?? null;
  // Only the last time it was asked counts, and none once the section is gone.
  const asked = useRef(0);
  const load = useCallback(async () => {
    asked.current += 1;
    const mine = asked.current;
    setFound(null);
    const result = await readSubstitutes(booking.id);
    if (mine !== asked.current) return;
    setFound('data' in result ? result.data : 'failed');
    onAnswer();
  }, [booking.id, onAnswer]);
  useEffect(() => {
    load();
    return () => {
      asked.current += 1;
    };
  }, [load]);
  const another = (
    <Actions
      primary={
        <Button
          variant="soft"
          label={t('bookings.findAnother')}
          onPress={() =>
            router.push({
              pathname: '/search',
              params: {
                service: booking.service,
                ...(booking.pets[0] && { pet: booking.pets[0].species }),
              },
            })
          }
        />
      }
    />
  );
  return (
    <View className="gap-3">
      <Text variant="title" accessibilityRole="header">
        {t('bookings.substitutesTitle')}
      </Text>
      {found === null ? <Loading /> : null}
      {found === 'failed' ? (
        <ErrorState message={t('bookings.substitutesFailed')} retry={load} />
      ) : null}
      {list && list.length === 0 ? (
        <Text className="text-ink">{t('bookings.substitutesNone')}</Text>
      ) : null}
      {data && list && list.length > 0 ? (
        <>
          <Text className="text-sm">{t('bookings.substitutesHint')}</Text>
          {list.map((one) => {
            const name = `${one.firstName} ${one.lastInitial}.`;
            const difference =
              one.differenceCents === 0
                ? t('bookings.sameTotal')
                : t(one.differenceCents > 0 ? 'bookings.moreBy' : 'bookings.lessBy', {
                    amount: euros(Math.abs(one.differenceCents)),
                  });
            return (
              <PressableScale
                key={one.sitterId}
                accessibilityRole="button"
                accessibilityHint={t('bookings.ask')}
                onPress={() => router.push(replacementLink(data.stay, one.sitterId))}
                className="flex-row gap-3 rounded-card bg-surface p-3 shadow-card"
              >
                <Avatar uri={one.photo && photoUrl(one.photo)} name={one.firstName} size="lg" />
                <View className="flex-1 gap-1">
                  <Text variant="title" numberOfLines={1}>
                    {name}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <MapPin size={14} color={muted} />
                    <Text className="flex-1 text-sm" numberOfLines={1}>
                      {one.city}
                    </Text>
                  </View>
                  {one.rating ? <RatingTag rating={one.rating} /> : null}
                </View>
                <View className="items-end justify-center">
                  <Text className="font-heading text-base text-ink">{euros(one.totalCents)}</Text>
                  <Text className="text-sm">{difference}</Text>
                </View>
              </PressableScale>
            );
          })}
        </>
      ) : null}
      {/* Only once the list is in: drawn earlier, it would jump down when the cards arrive, and a press
          at that moment would land on a card or on nothing. */}
      {found === null ? null : another}
    </View>
  );
}
