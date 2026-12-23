import { type RefObject, useEffect, useRef } from 'react';
import { Platform } from 'react-native';

type Press = { choice: Element; event: Event };
type Early = { presses: Press[]; stop: () => void };
const early = (): Early | undefined =>
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? (window as unknown as { earlyPresses?: Early }).earlyPresses
    : undefined;

/**
 * Goes in the HTML. The server sends the page ready to be pressed, before its code arrives: what is chosen
 * or ticked meanwhile is written down here, and each field takes its own when it starts.
 */
export const EARLY_PRESSES = `(function(){
  var presses=[];
  function note(event){
    var choice=event.target.closest&&event.target.closest('[role=radio],[role=checkbox]');
    if(choice)presses.push({choice:choice,event:event});
  }
  document.addEventListener('click',note,true);
  window.earlyPresses={presses:presses,stop:function(){document.removeEventListener('click',note,true)}};
})()`;

/** The page has started: from now on React answers every press by itself. */
export function endEarlyPresses(): void {
  early()?.stop();
}

/**
 * Calls `take` once, on starting, with what was pressed inside `box` before, in order. The press that is
 * going on is left out: it is what made React start this part of the page, and React answers it next.
 */
export function useEarlyPresses(take: (pressed: Element[], box: Element) => void) {
  const box = useRef(null) as RefObject<never>;
  const latest = useRef(take);
  latest.current = take;
  useEffect(() => {
    const here = box.current as Element | null;
    const pressed = early()
      ?.presses.filter(({ choice, event }) => here?.contains(choice) && event !== window.event)
      .map(({ choice }) => choice);
    if (here && pressed?.length) latest.current(pressed, here);
  }, []);
  return box;
}
