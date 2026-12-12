import type { Result } from '../api';

/** What both implementations of the map (web and phone) are given. */
import type { Area } from './map-style';

export interface MapProps {
  sitters: Result[];
  /** The sitter whose card is showing; the map highlights them. */
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Bring the selected sitter to the middle. Off when the selection follows the mouse. */
  recentre?: boolean;
  /** Someone moved the map themselves: the part now in view, as a search (not when it moves by itself). */
  onMoved?: (area: Area) => void;
  /** Move the camera without animating. */
  reducedMotion: boolean;
}
