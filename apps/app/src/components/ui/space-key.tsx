import type { ReactNode } from 'react';
import { Platform, View, type ViewProps } from 'react-native';

/**
 * On the web the space bar is the key of switches and checkboxes, but React Native only listens to
 * Enter on anything that is not a button. On a phone it does nothing.
 */
export function SpaceKey({
  onSpace,
  className,
  children,
}: {
  onSpace?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const press: ViewProps['onKeyDown'] = (event) => {
    if (Platform.OS !== 'web' || event.nativeEvent.key !== ' ' || !onSpace) return;
    // It would scroll the page too.
    event.preventDefault();
    onSpace();
  };
  return (
    <View onKeyDown={press} className={className}>
      {children}
    </View>
  );
}
