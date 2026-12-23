import Camera from 'lucide-react-native/icons/camera';
import Images from 'lucide-react-native/icons/images';
import PawPrint from 'lucide-react-native/icons/paw-print';
import Tag from 'lucide-react-native/icons/tag';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Row, Rows } from '../../components/ui/row';
import { Switch } from '../../components/ui/switch';
import { Text } from '../../components/ui/text';
import type { Section } from '../account/section';
import { useMyGallery } from '../gallery/use-gallery';
import { PayoutSetup } from '../payments/payout-setup';
import { useMyOffer } from './api';
import { euros } from './money';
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

/** What an active sitter has to keep up to date: the offer, the photos of the home and whether they take bookings. */
export function SitterRows({
  hasPhoto,
  busy,
  onStop,
  current = null,
}: {
  hasPhoto: boolean;
  busy: boolean;
  onStop: () => void;
  current?: Section | null;
}) {
  const { t } = useTranslation();
  const { state } = useMyOffer();
  const { gallery } = useMyGallery();
  const offer = state && 'data' in state ? state.data.offer : null;
  const price = offer && shownPrice(offer.prices);

  return (
    <View className="gap-3">
      <Rows tone="sun">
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
          value={price ? `${t('sitter.from')} ${euros(price.cents)}` : undefined}
          href="/sitter"
          current={current === 'offer'}
        />
        <Row
          icon={Images}
          label={t('gallery.title')}
          value={
            gallery
              ? t('gallery.position', { n: gallery.photos.length, total: gallery.max })
              : undefined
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
