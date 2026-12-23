import Eye from 'lucide-react-native/icons/eye';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import type { MyGallery } from '../gallery/use-gallery';
import type { Me } from '../profile/api';
import { useSitterReviews } from '../reviews/api';
import { ResultBody } from '../search/result-card';
import { inCents } from './schema';

type Service = { on: boolean; price: string };

export type OfferValues = {
  description: string;
  services: { boarding: Service; visits: Service; walks: Service };
  pets: string[];
  weekdays: string[];
};

const cents = (service: Service) => (service.on ? inCents(service.price.trim()) : null);

/**
 * How the offer will look to whoever searches, from what the form holds right now (spec 024, D10): the card of
 * the search, made by the same piece as the results, and the start of the sitter's page. Only to look at:
 * hidden from screen readers, which read the form itself.
 */
export function OfferPreview({
  me,
  gallery,
  values,
}: {
  me: Me;
  gallery: MyGallery;
  values: OfferValues;
}) {
  const { t } = useTranslation();
  const muted = useThemeColor('muted');
  const first = gallery?.photos[0];
  const preview = me.preview;
  // The rating they already have, as a search shows it: «Nuevo» only for whom nobody has rated.
  const rating = useSitterReviews(preview?.id ?? '').state?.rating ?? null;
  if (!preview) return null;
  const about = values.description.trim();

  return (
    <View className="gap-2">
      <View className="min-h-6 flex-row items-center gap-2">
        <Eye size={16} color={muted} />
        <Text className="font-semibold text-sm">{t('offer.previewLabel')}</Text>
      </View>
      <View testID="offer-preview" aria-hidden className="gap-4">
        <View className="rounded-card bg-surface shadow-card">
          <ResultBody
            narrow
            where={preview.city}
            sitter={{
              firstName: preview.firstName,
              lastInitial: preview.lastInitial,
              city: preview.city,
              photo: me.photo,
              prices: {
                boarding: cents(values.services.boarding),
                visits: cents(values.services.visits),
                walks: cents(values.services.walks),
              },
              rating,
              home: first ? { photo: first.photo, width: first.width, height: first.height } : null,
              distanceKm: 0,
            }}
          />
        </View>
        <View className="gap-2 rounded-card bg-surface p-5 shadow-card">
          <Text className="font-semibold text-sm">{t('offer.previewAbout')}</Text>
          <Text numberOfLines={5} className={about ? 'text-ink' : ''}>
            {about || t('offer.previewEmpty')}
          </Text>
          {values.weekdays.length ? (
            <View className="mt-1 flex-row gap-1">
              {['1', '2', '3', '4', '5', '6', '7'].map((day) => {
                const on = values.weekdays.includes(day);
                return (
                  <View
                    key={day}
                    testID="offer-day"
                    className={`aspect-square max-w-8 flex-1 items-center justify-center rounded-full ${on ? 'bg-forest' : 'bg-mist'}`}
                  >
                    <Text className={`font-semibold text-xs ${on ? 'text-surface' : ''}`}>
                      {t(`offer.dayShort.${day}`)}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
