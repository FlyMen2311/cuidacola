import Camera from 'lucide-react-native/icons/camera';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Images from 'lucide-react-native/icons/images';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Tag from 'lucide-react-native/icons/tag';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Skeleton } from '../../components/motion';
import { Row, Rows } from '../../components/ui/row';
import { Switch } from '../../components/ui/switch';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import type { Section } from '../account/section';
import { useMyGallery } from '../gallery/use-gallery';
import { PayoutSetup } from '../payments/payout-setup';
import { useMyOffer } from './api';
import { euros } from './money';
import { seenInSearch } from './seen';
import { shownPrice } from './shown-price';

/** Everything about caring for pets is of this colour, so it is easy to spot. */
export function BecomeSitter({ onJoin }: { onJoin: () => void }) {
  const { t } = useTranslation();
  return (
    <Rows tone="sun">
      <Row icon={PawPrint} label={t('sitter.join')} hint={t('sitter.body')} onPress={onJoin} />
    </Rows>
  );
}

/** While a value loads: on a desktop it has a line of its own, under the label. */
const KEEPS_ITS_LINE = '\u00a0';

/** What an active sitter has to keep up to date: the offer, the photos of the home and whether they take bookings. */
export function SitterRows({
  hasPhoto,
  hidden,
  busy,
  onStop,
  current = null,
}: {
  hasPhoto: boolean;
  /** Hidden by the team until they change something. */
  hidden: boolean;
  busy: boolean;
  onStop: () => void;
  current?: Section | null;
}) {
  const { t } = useTranslation();
  const { state } = useMyOffer();
  const { gallery } = useMyGallery();
  const offer = state && 'data' in state ? state.data.offer : null;
  const price = offer && shownPrice(offer.prices);
  const seen = seenInSearch({
    hasPhoto,
    hasOffer: state && 'data' in state ? Boolean(offer) : null,
    hidden,
  });

  return (
    <View className="gap-3">
      <Rows tone="sun">
        {seen ? <SeenLine seen={seen} /> : null}
        {/* Its place is kept, so that nothing under it moves away from a finger about to press it. */}
        {state || hidden ? null : (
          <View
            className={`justify-center px-2 ${hasPhoto ? 'min-h-14' : 'min-h-[4.25rem] lg:min-h-[5.75rem]'}`}
          >
            <Skeleton className="h-5 w-3/4 rounded-field" />
          </View>
        )}
        {hasPhoto ? null : (
          <Row
            icon={Camera}
            label={t('account.addMyPhoto')}
            hint={t('offer.needsPhoto')}
            href="/profile"
          />
        )}
        {/* Until it is known which of the two it is, it does not say that something is missing. */}
        <Row
          icon={Tag}
          label={t(state && 'data' in state && !offer ? 'offer.complete' : 'offer.edit')}
          value={
            price ? `${t('sitter.from')} ${euros(price.cents)}` : state ? undefined : KEEPS_ITS_LINE
          }
          href="/sitter"
          current={current === 'offer'}
        />
        <Row
          icon={Images}
          label={t('gallery.title')}
          value={
            gallery
              ? t('gallery.position', { n: gallery.photos.length, total: gallery.max })
              : KEEPS_ITS_LINE
          }
          href={{ pathname: '/gallery', params: { from: 'account' } }}
          current={current === 'gallery'}
        />
        <View className="min-h-14 flex-row items-center justify-between gap-3 px-2">
          <Text className="flex-1 font-semibold text-ink">{t('account.sitter')}</Text>
          <Switch label={t('account.sitter')} value disabled={busy} onChange={onStop} />
        </View>
      </Rows>
      <PayoutSetup />
    </View>
  );
}

/** Whether anyone finds them, and what is missing if not: being switched on is not enough (spec 041). */
function SeenLine({ seen }: { seen: NonNullable<ReturnType<typeof seenInSearch>> }) {
  const { t } = useTranslation();
  const forest = useThemeColor('forest');
  const Icon = seen === 'seen' ? Eye : EyeOff;
  return (
    <View
      role="status"
      aria-live="polite"
      accessibilityLiveRegion="polite"
      className="min-h-14 flex-row items-center gap-3 px-2 py-3"
    >
      <Icon size={22} color={forest} />
      <View className="flex-1">
        <Text className="font-semibold text-ink">
          {t(seen === 'seen' ? 'seen.yes' : 'seen.no')}
        </Text>
        {seen === 'seen' ? null : <Text className="text-ink text-sm">{t(`seen.${seen}`)}</Text>}
      </View>
    </View>
  );
}
