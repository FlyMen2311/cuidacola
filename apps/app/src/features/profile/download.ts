import { Share } from 'react-native';

/** On a phone the share sheet is where a file goes: mail, notes, drive... */
export async function download(_filename: string, content: string): Promise<void> {
  await Share.share({ message: content });
}
