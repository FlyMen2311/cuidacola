import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Picture } from '../../components/ui/picture';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import { RatingTag } from '../reviews/stars';
import { euros } from '../sitter/money';
import { SERVICES, type Service, shownPrice } from '../sitter/shown-price';
import type { Result } from './api';

type Props = {
  sitter: Result;
  /** What was looked for: its price is the one that is shown. */
  service?: Service;
  /** Over the map there is no room for the home: the face goes instead. */
  compact?: boolean;
  /** Among the first of the list: its picture does not wait. */
  first?: boolean;
  /** The sitter is the one picked on the map next to the list (desktop). */
  active?: boolean;
  /** The mouse is over the card, or left it. */
  onHover?: (over: boolean) => void;
};

/** The home with the face over it, to compare homes (spec 020, D2). Without photos, the face alone. */
export function ResultCard({ sitter, service, compact, first, active = false, onHover }: Props) {
  const router = useRouter();

  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/sitters/[id]',
          params: { id: sitter.id, ...(service && { service }) },
        })
      }
      onHoverIn={() => onHover?.(true)}
      onHoverOut={() => onHover?.(false)}
      // The border only exists on a desktop, where it marks the card picked on the map.
      className={`rounded-card bg-surface shadow-card hover:shadow-lift lg:border-2 ${
        active ? 'lg:border-coral lg:shadow-lift' : 'lg:border-transparent'
      }`}
    >
      <ResultBody sitter={sitter} service={service} compact={compact} first={first} />
    </PressableScale>
  );
}

/**
 * What a result card holds, without being something to press: the offer's preview uses it too (spec 024, D10).
 * `where` replaces the town and distance, which a sitter looking at their own card has no use for.
 */
export function ResultBody({
  sitter,
  service,
  compact,
  first,
  where,
  narrow = false,
}: Pick<Props, 'service' | 'compact' | 'first'> & {
  sitter: Omit<Result, 'area' | 'id' | 'pets'>;
  where?: string;
  /** In a column too narrow for the price beside the name: it goes under the rest. */
  narrow?: boolean;
}) {
  const { t } = useTranslation();
  // The address that failed, and not just that one did: the next search may bring another photo.
  const [broken, setBroken] = useState<string | null>(null);
  const home = compact || broken === sitter.home?.photo ? null : sitter.home;
  // Under a kilometre says nothing more than "next door", and rounding would show "0 km".
  const distance =
    sitter.distanceKm < 1
      ? t('search.veryNear')
      : t('search.distance', { count: sitter.distanceKm });
  const price = shownPrice(sitter.prices, service);
  const face = (size: 'md' | 'lg') => (
    <Avatar size={size} uri={sitter.photo && photoUrl(sitter.photo)} name={sitter.firstName} />
  );

  return (
    <>
      {home ? (
        <View>
          <View className="h-40 overflow-hidden rounded-t-card bg-mist lg:rounded-t-[22px]">
            <Picture
              uri={photoUrl(home.photo)}
              first={first}
              // An address that no longer works leaves the card with the face, without a gap.
              onError={() => setBroken(home.photo)}
            />
          </View>
          <View className="absolute -bottom-5 left-4 rounded-full border-4 border-surface">
            {face('md')}
          </View>
        </View>
      ) : null}
      <View className={`flex-row items-center gap-3 p-4 ${home ? 'pt-7' : ''}`}>
        {home ? null : face(compact || narrow ? 'md' : 'lg')}
        <View className="flex-1 gap-1">
          <Text variant="title" className="text-lg" numberOfLines={1}>
            {`${sitter.firstName} ${sitter.lastInitial}.`}
          </Text>
          <Text className="text-sm" numberOfLines={2}>
            {where ?? `${sitter.city} · ${distance}`}
          </Text>
          <View className="flex-row flex-wrap items-center gap-1">
            {sitter.rating ? (
              <RatingTag rating={sitter.rating} />
            ) : (
              <Badge tone="sun" label={t('search.newSitter')} />
            )}
            {/* Whoever looks for one service knows already that they all give it. */}
            {service
              ? null
              : SERVICES.filter((one) => sitter.prices[one]).map((one) => (
                  <Badge key={one} tone="forest" label={t(`sitter.${one}`)} />
                ))}
          </View>
        </View>
        {price && !narrow ? (
          <View className="items-end">
            {price.from ? <Text className="text-sm">{t('sitter.from')}</Text> : null}
            <Text variant="title">{euros(price.cents)}</Text>
            <Text className="text-sm">{t(`sitter.unit.${price.service}`)}</Text>
          </View>
        ) : null}
      </View>
      {price && narrow ? (
        <View className="flex-row items-baseline gap-1.5 border-mist border-t px-4 py-3">
          {price.from ? <Text className="text-sm">{t('sitter.from')}</Text> : null}
          <Text variant="title">{euros(price.cents)}</Text>
          <Text className="text-sm">{t(`sitter.unit.${price.service}`)}</Text>
        </View>
      ) : null}
    </>
  );
}
