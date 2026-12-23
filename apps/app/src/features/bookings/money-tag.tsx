import { useTranslation } from 'react-i18next';

import { Badge } from '../../components/ui/badge';

export type MoneyState =
  | 'unpaid'
  | 'pending'
  | 'held'
  | 'frozen'
  | 'released'
  | 'cancelledKept'
  | 'refunded'
  | 'partly_refunded';

const tones: Record<MoneyState, 'neutral' | 'sun' | 'forest' | 'coral'> = {
  unpaid: 'neutral',
  pending: 'sun',
  held: 'sun',
  frozen: 'sun',
  released: 'forest',
  cancelledKept: 'forest',
  refunded: 'coral',
  partly_refunded: 'coral',
};

/** Where the money is, as a coloured tag instead of small grey text (spec 025, D2). */
export function MoneyTag({ state }: { state: MoneyState }) {
  const { t } = useTranslation();
  return <Badge tone={tones[state]} label={t(`payments.short.${state}`)} />;
}
