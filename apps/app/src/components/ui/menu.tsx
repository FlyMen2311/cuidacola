import EllipsisVertical from 'lucide-react-native/icons/ellipsis-vertical';
import { type ComponentType, type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, useWindowDimensions, View, type ViewInstance } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDesktop } from '../../hooks/use-desktop';
import { useThemeColor } from '../../hooks/use-theme-color';
import { PressableScale } from '../motion';
import { placeMenu } from './menu-place';
import { Text } from './text';

type Box = { x: number; y: number; width: number; height: number };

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

/**
 * The modal keeps the focus inside and gives it back to the button when it goes; Escape and the back
 * button of the phone close it.
 */
function Sheet({
  label,
  anchor,
  onClose,
  children,
}: {
  label: string;
  anchor: Box;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const desktop = useDesktop();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const [size, setSize] = useState({ width: 0, height: 0 });

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={onClose}
      accessibilityLabel={label}
    >
      {/* Whoever does not see it has the button that closes. */}
      <Pressable
        onPress={onClose}
        tabIndex={-1}
        aria-hidden
        importantForAccessibility="no"
        className={`absolute inset-0 ${desktop ? '' : 'bg-ink/40'}`}
      />
      <View
        onLayout={({ nativeEvent: { layout } }) =>
          setSize({ width: layout.width, height: layout.height })
        }
        style={
          desktop ? placeMenu(anchor, size, screen) : { paddingBottom: Math.max(insets.bottom, 16) }
        }
        className={
          desktop
            ? `absolute w-72 rounded-card bg-surface p-2 shadow-lift ${size.height ? '' : 'opacity-0'}`
            : 'absolute inset-x-0 bottom-0 rounded-t-[28px] bg-surface px-3 pt-4'
        }
      >
        {children}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          className="min-h-12 justify-center rounded-control px-3 py-2 hover:bg-forest-soft"
        >
          <Text className="font-semibold">{t('common.close')}</Text>
        </PressableScale>
      </View>
    </Modal>
  );
}
