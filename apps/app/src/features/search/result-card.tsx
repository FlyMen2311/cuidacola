import { useRouter } from 'expo-router';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import MapPin from 'lucide-react-native/icons/map-pin';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { photoUrl } from '../media/photo';
import { RatingTag } from '../reviews/stars';
import { euros } from '../sitter/money';
import type { Result } from './api';

const services = ['boarding', 'visits', 'walks'] as const;

type Props = {
  sitter: Result;
  /** The sitter is the one picked on the map next to the list (desktop). */
  active?: boolean;
  /** The mouse is over the card, or left it. */
  onHover?: (over: boolean) => void;
};

export function ResultCard({ sitter, active = false, onHover }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const muted = useThemeColor('forest');
  const name = `${sitter.firstName} ${sitter.lastInitial}.`;
  // Under a kilometre says nothing more than "next door", and rounding would show "0 km".
  const distance =
    sitter.distanceKm < 1
      ? t('search.veryNear')
      : t('search.distance', { count: sitter.distanceKm });
  const offered = services.filter((service) => sitter.prices[service]);
  const cheapest = Math.min(...offered.map((service) => sitter.prices[service] ?? Infinity));

  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/sitters/[id]', params: { id: sitter.id } })}
      onHoverIn={() => onHover?.(true)}
      onHoverOut={() => onHover?.(false)}
      // The border only exists on a desktop, where it marks the card picked on the map; the
      // padding gives up what the border takes, so the card has the size it has on a phone.
      className={`flex-row gap-3 rounded-card bg-surface p-3 shadow-card hover:shadow-lift lg:border-2 lg:p-2.5 ${
        active ? 'lg:border-coral lg:shadow-lift' : 'lg:border-transparent'
      }`}
    >
      <Avatar
        square
        size="xl"
        uri={sitter.photo && photoUrl(sitter.photo)}
        name={sitter.firstName}
      />
      <View className="flex-1 justify-between py-1">
        <View className="gap-1">
          <Text variant="title" numberOfLines={1}>
            {name}
          </Text>
          <View className="flex-row items-center gap-1">
            <MapPin size={14} color={muted} />
            <Text className="flex-1 text-sm" numberOfLines={1}>
              {`${sitter.city} · ${distance}`}
            </Text>
          </View>
          {sitter.rating ? <RatingTag rating={sitter.rating} /> : null}
        </View>
        <View className="gap-1">
          {/* "New" sits with the services, so the badges share one row and the card stays short. */}
          <View className="flex-row flex-wrap gap-1">
            {sitter.rating ? null : <Badge tone="sun" label={t('search.newSitter')} />}
            {offered.map((service) => (
              <Badge key={service} tone="forest" label={t(`sitter.${service}`)} />
            ))}
          </View>
          <View className="flex-row items-center justify-end">
            <Text className="font-heading text-base text-ink">
              {t('search.from', { price: euros(cheapest) })}
            </Text>
            <ChevronRight size={18} color={muted} />
          </View>
        </View>
      </View>
    </PressableScale>
  );
}
