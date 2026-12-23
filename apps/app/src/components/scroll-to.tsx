import {
  type ComponentRef,
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
} from 'react';
import { Platform, type ScrollView, type View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Focusable = { focus: () => void };
type Box = ComponentRef<typeof View>;

const ScrollTo = createContext<((view: Box) => void) | null>(null);

/** Lets what is inside a page bring itself into view. */
export function ScrollToProvider({
  scroll,
  children,
}: {
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  // The clock, the bar with the back button, and the label over the choice.
  const above = useSafeAreaInsets().top + 120;
  const show = useCallback(
    (view: Box) => {
      const content = scroll.current?.getInnerViewRef();
      if (!content) return;
      view.measureLayout(content, (_x, y) =>
        scroll.current?.scrollTo({ y: Math.max(0, y - above), animated: !reduced }),
      );
    },
    [scroll, above, reduced],
  );
  return <ScrollTo.Provider value={show}>{children}</ScrollTo.Provider>;
}

/**
 * The ref of a group of choices in a form. A browser scrolls to what takes the focus; a phone only does so
 * with a text field, so there the page is asked to.
 */
export function useChoiceRef() {
  const show = useContext(ScrollTo);
  return useCallback(
    (register: (target: Focusable | null) => void) => (view: Box | null) =>
      register(view && Platform.OS !== 'web' && show ? { focus: () => show(view) } : view),
    [show],
  );
}
