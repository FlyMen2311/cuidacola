import type { Light } from './lighten';

/** What the server keeps of the longest side: more than this would be sent to be thrown away. */
const SIDE = 1600;
/** Lighter than this it goes as it is, so the team can tell the same file from any browser. */
const LIGHT = 1024 * 1024;

/**
 * In a browser nothing makes a photo smaller before sending it, and those of a phone with many megapixels
 * would be refused (spec 019, D13). It also leaves behind what the phone wrote in it, like the place.
 * One that the browser cannot open goes as it is, and the server answers.
 */
export async function lighten(uri: string, mimeType: string): Promise<Light> {
  const asItIs = { uri, mimeType, release: () => {} };
  const { size } = await (await fetch(uri)).blob();
  if (size <= LIGHT) return asItIs;

  const picture = new Image();
  picture.src = uri;
  try {
    await picture.decode();
  } catch {
    return asItIs;
  }
  // Already standing as it was taken.
  const { naturalWidth, naturalHeight } = picture;
  const scale = Math.min(1, SIDE / Math.max(naturalWidth, naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(naturalHeight * scale));
  const pen = canvas.getContext('2d');
  if (!pen) return asItIs;
  // A JPEG has no transparency: without this, it would come out black.
  pen.fillStyle = 'white';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const light = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
  if (!light || light.size >= size) return asItIs;

  const made = URL.createObjectURL(light);
  return { uri: made, mimeType: light.type, release: () => URL.revokeObjectURL(made) };
}
