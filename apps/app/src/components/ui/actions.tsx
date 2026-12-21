import type { ReactNode } from 'react';
import { View } from 'react-native';

type Props = {
  /** The one thing to do: at the right of a desktop, as wide as its text but never under 200 px. */
  primary: ReactNode;
  /** The other way out, beside it on a desktop. On a phone it goes under the main one. */
  secondary?: ReactNode;
  /** Inside a narrow side card the one action fills it, as in the mockup (never over 360 px there). */
  wide?: boolean;
};

/** Orders the actions of a form or a screen (spec 025, D4). */
export function Actions({ primary, secondary, wide = false }: Props) {
  return (
    <View className="w-full flex-col gap-2 lg:flex-row lg:items-center lg:justify-end lg:gap-3">
      <View className={`w-full lg:order-last ${wide ? '' : 'lg:w-auto lg:min-w-[200px]'}`}>
        {primary}
      </View>
      {secondary ? <View className="w-full lg:order-first lg:w-auto">{secondary}</View> : null}
    </View>
  );
}
