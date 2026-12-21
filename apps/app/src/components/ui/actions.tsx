import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useDesktop } from '../../hooks/use-desktop';

type Props = {
  /** The one thing to do: at the right of a desktop, as wide as its text but never under 200 px. */
  primary: ReactNode;
  /** The other way out, beside it on a desktop. On a phone it goes under the main one. */
  secondary?: ReactNode;
  /** Inside a narrow side card the one action fills it, as in the mockup (never over 360 px there). */
  wide?: boolean;
};

/**
 * Orders the actions of a form or a screen (spec 025, D4). They are written in the order they are seen, so that the
 * keyboard and a screen reader go as the eye does: on a desktop the other way out first, then the main one on the right;
 * on a phone the main one on top.
 */
export function Actions({ primary, secondary, wide = false }: Props) {
  const desktop = useDesktop();
  const main = (
    <View key="primary" className={`w-full ${wide ? '' : 'lg:w-auto lg:min-w-[200px]'}`}>
      {primary}
    </View>
  );
  const other = secondary ? (
    <View key="secondary" className="w-full lg:w-auto">
      {secondary}
    </View>
  ) : null;
  return (
    <View className="w-full flex-col gap-2 lg:flex-row lg:items-center lg:justify-end lg:gap-3">
      {desktop ? [other, main] : [main, other]}
    </View>
  );
}
