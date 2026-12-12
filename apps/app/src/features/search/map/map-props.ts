import type { Result } from '../api';

/** What both implementations of the map (web and phone) are given. */
export interface MapProps {
  sitters: Result[];
  /** The sitter whose card is showing; the map highlights them. */
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Move the camera without animating. */
  reducedMotion: boolean;
}
