import { SafeAreaView } from 'react-native-safe-area-context';
import { withUniwind } from 'uniwind';

/** Uniwind only styles React Native's own components; this one has to be wrapped. */
export const SafeArea = withUniwind(SafeAreaView);
