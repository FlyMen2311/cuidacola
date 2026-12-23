import { Platform, TextInput } from 'react-native';

/**
 * Someone is in a text field, writing or about to. What arrives late must not fill it then: a postal code
 * put there under their fingers leaves no room for theirs, and they search somewhere else.
 */
export function isWriting(): boolean {
  // The browser itself is asked: the field may have been entered before the code of the page arrived.
  if (Platform.OS === 'web') return document.activeElement?.tagName === 'INPUT';
  return TextInput.State.currentlyFocusedInput() != null;
}
