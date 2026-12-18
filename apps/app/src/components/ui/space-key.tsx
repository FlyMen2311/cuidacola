import type { ReactNode } from 'react';
import { Platform, View, type ViewProps } from 'react-native';

/**
 * On the web the space bar is the key of switches, checkboxes, radios and tabs, but React Native only
 * listens to Enter on anything that is not a button. On a phone it does nothing.
 */
export const onSpace =
  (press?: () => void): ViewProps['onKeyDown'] =>
  (event) => {
    if (Platform.OS !== 'web' || event.nativeEvent.key !== ' ' || !press) return;
    // It would scroll the page too.
    event.preventDefault();
    press();
  };

/** Around a control that is not a `PressableScale`, which already does it. */
export function SpaceKey({
  onSpace: press,
  className,
  children,
}: {
  onSpace?: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <View onKeyDown={onSpace(press)} className={className}>
      {children}
    </View>
  );
}
