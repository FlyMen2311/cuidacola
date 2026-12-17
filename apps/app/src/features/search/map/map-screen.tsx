import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, useWindowDimensions, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { Rise } from '../../../components/motion';
import { SafeArea } from '../../../components/ui/safe-area';
import type { Query, Result } from '../api';
import { ResultCard } from '../result-card';
import type { MapProps } from './map-props';
import { ResultsMap } from './results-map';

const GAP = 12;
const SIDE = 20;
const MAX_WIDTH = 672;
const MAX_CARD = 400;
// The next card shows a little at the edge, which says that there are more to swipe to.
const PEEK = 36;

/**
 * The results as a map with the cards of the sitters over its bottom edge. Touching a pin shows its
 * card and swiping the cards moves the map: one selection, two ways to change it. There is no
 * vertical scroll here, because it would fight with the gestures of the map.
 */
export function MapScreen({
  sitters,
  service,
  header,
  onMoved,
  areaButton,
}: {
  sitters: Result[];
  /** What was looked for. */
  service?: Query['service'];
  header: ReactNode;
  onMoved?: MapProps['onMoved'];
  /** Over the top of the map, for what the screen does with a moved map. */
  areaButton?: ReactNode;
}) {
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const cards = useRef<ScrollViewInstance>(null);
  const [selectedId, setSelectedId] = useState<string | null>(sitters[0]?.id ?? null);

  const cardWidth = Math.min(Math.min(width, MAX_WIDTH) - SIDE * 2 - PEEK, MAX_CARD);
  const step = cardWidth + GAP;

  // A new search starts again from its first result.
  useEffect(() => {
    setSelectedId(sitters[0]?.id ?? null);
    cards.current?.scrollTo({ x: 0, animated: false });
  }, [sitters]);

  const select = (id: string) => {
    setSelectedId(id);
    const index = sitters.findIndex((one) => one.id === id);
    if (index >= 0) cards.current?.scrollTo({ x: index * step, animated: !reduced });
  };

  return (
    <SafeArea className="flex-1 bg-cream" edges={['top']}>
      <View className="w-full max-w-2xl gap-3 self-center px-5 pt-3 pb-3">{header}</View>
      <View className="w-full max-w-2xl flex-1 self-center px-5 pb-4">
        <View className="flex-1">
          <ResultsMap
            sitters={sitters}
            selectedId={selectedId}
            onSelect={select}
            onMoved={onMoved}
            reducedMotion={reduced}
          />
          {areaButton}
          <View className="absolute inset-x-0 bottom-0">
            <Rise>
              <ScrollView
                ref={cards}
                horizontal
                showsHorizontalScrollIndicator={false}
                snapToInterval={step}
                decelerationRate="fast"
                contentContainerStyle={{ gap: GAP, paddingHorizontal: 8, paddingBottom: 8 }}
                onMomentumScrollEnd={(event) => {
                  const index = Math.round(event.nativeEvent.contentOffset.x / step);
                  const next = sitters[index];
                  if (next && next.id !== selectedId) setSelectedId(next.id);
                }}
              >
                {sitters.map((sitter) => (
                  <View key={sitter.id} style={{ width: cardWidth }}>
                    <ResultCard compact sitter={sitter} service={service} />
                  </View>
                ))}
              </ScrollView>
            </Rise>
          </View>
        </View>
      </View>
    </SafeArea>
  );
}
