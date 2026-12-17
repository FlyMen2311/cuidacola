import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import { type ComponentType, useRef, useState } from 'react';
import { View, type ViewInstance } from 'react-native';

import { useThemeColor } from '../../hooks/use-theme-color';
import { PressableScale } from '../motion';
import { type Box, Sheet } from './sheet';
import { Text } from './text';

export type MenuItem = {
  key: string;
  label: string;
  icon?: ComponentType<{ size: number; color: string }>;
  /** It takes something away: the label goes in the colour of what asks for care. */
  danger?: boolean;
  onPress: () => void;
};

/**
 * The three dots with what is not used every day (spec 020, D5): a sheet from the bottom on a phone,
 * next to the button on a desktop.
 */
export function Menu({ label, items }: { label: string; items: MenuItem[] }) {
  const ink = useThemeColor('ink');
  const danger = useThemeColor('danger');
  const button = useRef<ViewInstance>(null);
  const [anchor, setAnchor] = useState<Box | null>(null);

  const open = () =>
    button.current?.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  const close = () => setAnchor(null);

  return (
    <View ref={button} collapsable={false}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={label}
        aria-haspopup="dialog"
        aria-expanded={anchor !== null}
        onPress={open}
        className="h-11 w-11 items-center justify-center rounded-full hover:bg-forest-soft"
      >
        <EllipsisVertical size={22} color={ink} />
      </PressableScale>
      {anchor ? (
        <Sheet label={label} anchor={anchor} onClose={close}>
          {items.map(({ key, label: text, icon: Icon, danger: careful, onPress }) => (
            <PressableScale
              key={key}
              accessibilityRole="button"
              accessibilityLabel={text}
              onPress={() => {
                close();
                onPress();
              }}
              className="min-h-12 flex-row items-center gap-3 rounded-control px-3 py-2 hover:bg-forest-soft"
            >
              {Icon ? <Icon size={20} color={careful ? danger : ink} /> : null}
              <Text className={`flex-1 font-semibold ${careful ? 'text-danger' : 'text-ink'}`}>
                {text}
              </Text>
            </PressableScale>
          ))}
        </Sheet>
      ) : null}
    </View>
  );
}
