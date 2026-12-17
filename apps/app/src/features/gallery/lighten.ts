import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface Light {
  uri: string;
  mimeType: string;
  /** Once it is sent. */
  release: () => void;
}

/** What the server keeps of the longest side: more than this would be sent to be thrown away. */
const SIDE = 1600;
/** Lighter than this it goes as it is, so the team can tell the same file from any device. */
const LIGHT = 1024 * 1024;
/** Saved as a JPEG, what is transparent in these would come out black. */
const TRANSPARENT = ['image/png', 'image/webp'];

/**
 * The picker of a phone lowers the quality, not the size: one of 48 megapixels would be refused
 * (spec 019, D15). One that the phone cannot open goes as it is, and the server answers.
 */
export async function lighten(uri: string, mimeType: string): Promise<Light> {
  const asItIs = { uri, mimeType, release: () => {} };
  try {
    const size = new File(uri).size;
    if (size <= LIGHT) return asItIs;

    const format = TRANSPARENT.includes(mimeType) ? SaveFormat.PNG : SaveFormat.JPEG;
    const made = new File(await shrunk(uri, format));
    const discard = () => {
      try {
        made.delete();
      } catch {
        // It is in the temporary folder: the phone empties it.
      }
    };
    if (made.size >= size) {
      discard();
      return asItIs;
    }
    return { uri: made.uri, mimeType: `image/${format}`, release: discard };
  } catch {
    return asItIs;
  }
}

/** Opened already small, so that a huge one never fills the memory; freed without waiting for the collector. */
async function shrunk(uri: string, format: SaveFormat): Promise<string> {
  const context = ImageManipulator.manipulate(uri, { maxWidth: SIDE, maxHeight: SIDE });
  try {
    const picture = await context.renderAsync();
    try {
      return (await picture.saveAsync({ format, compress: 0.9 })).uri;
    } finally {
      picture.release();
    }
  } finally {
    context.release();
  }
}
