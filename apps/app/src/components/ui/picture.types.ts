export interface PictureProps {
  uri: string;
  /** What it shows. Without it, something around it says so already. */
  label?: string;
  /** The one people come to see: it goes before the rest. Those that are not wait until they are near. */
  first?: boolean;
  onError?: () => void;
}
