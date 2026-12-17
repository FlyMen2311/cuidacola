import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import X from 'lucide-react-native/icons/x';
import { type ComponentType, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  View,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { PressableScale } from '../../components/motion';
import { LightStatusIcons } from '../../components/status-icons';
import { SafeArea } from '../../components/ui/safe-area';
import { Text } from '../../components/ui/text';
import { useThemeColor } from '../../hooks/use-theme-color';
import { photoUrl } from '../media/photo';
import type { GalleryPhoto } from './use-gallery';
import { loads, pageAt, step } from './viewer-page';

function Round({
  label,
  icon: Icon,
  disabled = false,
  onPress,
}: {
  label: string;
  icon: ComponentType<{ size: number; color: string }>;
  disabled?: boolean;
  onPress: () => void;
}) {
  const ink = useThemeColor('ink');
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`h-12 w-12 items-center justify-center rounded-full bg-surface ${
        disabled ? 'opacity-40' : ''
      }`}
    >
      <Icon size={24} color={ink} />
    </PressableScale>
  );
}

/**
 * The photos at full size over the page (spec 019, D7): with the finger, the buttons or the keyboard.
 * The modal gives the focus back to the photo that was pressed, and closes with Escape or with the
 * back button of the phone.
 */
export function Viewer({
  photos,
  name,
  start,
  onClose,
}: {
  photos: GalleryPhoto[];
  /** Whose home it is. */
  name: string;
  start: number;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const row = useRef<ScrollViewInstance>(null);
  const [open, setOpen] = useState(start);
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Where a button is taking the row. Until it arrives, the photos it passes are not the open one.
  const going = useRef<number | null>(start);
  const total = photos.length;
  const current = photos[open];

  const go = (by: -1 | 1) => {
    const to = step(open, by, total);
    if (to === open) return;
    going.current = to;
    setOpen(to);
    row.current?.scrollTo({ x: to * size.width, animated: !reduced });
  };

  const latest = useRef(go);
  latest.current = go;
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const press = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      // The browser would also scroll the row a little by itself.
      event.preventDefault();
      latest.current(event.key === 'ArrowLeft' ? -1 : 1);
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, []);

  const opened = useRef(open);
  opened.current = open;
  // The first time, and when the phone is turned: the same photo, in its new place.
  useEffect(() => {
    if (size.width === 0) return;
    going.current = opened.current;
    row.current?.scrollTo({ x: opened.current * size.width, animated: false });
  }, [size.width]);

  // A finger or a trackpad takes over from the buttons: from then on, what is in front is the open one.
  const release = () => {
    going.current = null;
  };
  // Something that scrolls has to be reachable with the keyboard too.
  const browser = Platform.OS === 'web' ? { onWheel: release, tabIndex: 0 as const } : {};

  const describe = (photo: GalleryPhoto, index: number) =>
    photo.caption ?? t('gallery.photoOf', { n: index + 1, total, name });

  return (
    <Modal
      visible
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={onClose}
      accessibilityLabel={t('gallery.viewer', { name })}
    >
      <LightStatusIcons />
      <SafeArea className="flex-1 bg-ink">
        <View className="flex-row items-center justify-between p-4">
          <Text accessibilityLiveRegion="polite" className="font-semibold text-surface">
            {t('gallery.position', { n: open + 1, total })}
          </Text>
          <Round label={t('gallery.close')} icon={X} onPress={onClose} />
        </View>
        <View
          className="flex-1"
          onLayout={({ nativeEvent: { layout } }) =>
            setSize({ width: layout.width, height: layout.height })
          }
        >
          <ScrollView
            ref={row}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onTouchStart={release}
            {...browser}
            onScroll={({ nativeEvent }) => {
              const page = pageAt(nativeEvent.contentOffset.x, size.width, total);
              if (going.current === null) return setOpen(page);
              if (going.current === page) going.current = null;
            }}
          >
            {photos.map((photo, index) => (
              <View
                key={photo.id}
                style={size}
                aria-hidden={index !== open}
                importantForAccessibility={index === open ? 'auto' : 'no-hide-descendants'}
              >
                {loads(index, open) ? (
                  <>
                    {/* The page has already loaded the small one: it is there while the large one comes. */}
                    <Image
                      source={{ uri: photoUrl(photo.small) }}
                      style={StyleSheet.absoluteFill}
                      resizeMode="contain"
                      aria-hidden
                    />
                    <Image
                      source={{ uri: photoUrl(photo.photo) }}
                      style={StyleSheet.absoluteFill}
                      resizeMode="contain"
                      accessibilityLabel={describe(photo, index)}
                    />
                  </>
                ) : null}
              </View>
            ))}
          </ScrollView>
        </View>
        <View className="min-h-20 flex-row items-center justify-between gap-4 p-4">
          {total > 1 ? (
            <Round
              label={t('gallery.previous')}
              icon={ChevronLeft}
              disabled={open === 0}
              onPress={() => go(-1)}
            />
          ) : null}
          <Text className="flex-1 text-center text-surface">{current?.caption}</Text>
          {total > 1 ? (
            <Round
              label={t('gallery.next')}
              icon={ChevronRight}
              disabled={open === total - 1}
              onPress={() => go(1)}
            />
          ) : null}
        </View>
      </SafeArea>
    </Modal>
  );
}
