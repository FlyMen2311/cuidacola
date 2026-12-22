import { type ReactNode, type Ref, useEffect, useId, useRef } from 'react';
import { type AccessibilityRole, Platform, View, type ViewInstance } from 'react-native';

import { CHANGE } from '../motion';
import { MAIN_ID } from '../skip-link';

/** When what was pressed has gone for good, the page itself: the focus is never left nowhere. */
const toPage = () => {
  if (document.activeElement !== document.body) return;
  document.getElementById(MAIN_ID)?.focus({ preventScroll: true });
};

/**
 * For a question that takes the place of the button that opens it (spec 034). On the web the button takes the focus away
 * with it, and a screen reader is left nowhere: this leads it to the question, and back when it is left. `back` goes on
 * whatever takes the place of the question: the button, or what it says once done.
 */
export function useAsked(open: boolean) {
  const question = useRef<ViewInstance>(null);
  const back = useRef<ViewInstance>(null);
  const was = useRef(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || was.current === open) return;
    was.current = open;
    const to = (open ? question : back).current as unknown as HTMLElement | null;
    if (to) to.focus();
    else if (!open) toPage();
    // What is around it may still be opening, with no room yet to scroll to it: once it is still, it is brought into view.
    const still = setTimeout(() => {
      if (to && document.activeElement === to) to.scrollIntoView({ block: 'nearest' });
    }, CHANGE + 80);
    return () => clearTimeout(still);
  }, [open]);
  // It may go away while it is asked, once it is answered.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const { pathname } = window.location;
    return () => {
      if (was.current && window.location.pathname === pathname) toPage();
    };
  }, []);
  return { question, back };
}

type Props = {
  ref: Ref<ViewInstance>;
  className?: string;
  /** How the app for Android and iOS announces it; on the web it is a group with its name. */
  native?: AccessibilityRole;
  children: ReactNode;
} & (
  | {
      /** What it asks, as it is seen: it is read whole on arriving. */ says: ReactNode;
      label?: never;
    }
  | { /** When there is nothing written but its buttons. */ label: string; says?: never }
);

/** The focus goes to the question and never to one of its buttons: pressing Enter twice confirms nothing. */
export function Question({ ref, says, label, className, native, children }: Props) {
  const text = useId();
  return (
    <View
      ref={ref}
      {...(Platform.OS === 'web'
        ? {
            tabIndex: -1,
            role: 'group',
            'aria-label': label,
            'aria-labelledby': says ? text : undefined,
          }
        : { accessibilityRole: native })}
      className={`gap-3 outline-none web:scroll-my-24 ${className ?? ''}`}
    >
      {says ? (
        <View nativeID={text} className="gap-3">
          {says}
        </View>
      ) : null}
      {children}
    </View>
  );
}
