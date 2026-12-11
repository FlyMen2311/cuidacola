import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from './ui/text';

type Props = { title: string; subtitle?: string; error?: string | null; children: ReactNode };

/** Layout shared by the form screens: one title, one column, errors in one place. */
export function Screen({ title, subtitle, error, children }: Props) {
  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="w-full max-w-md self-center gap-4 p-6"
        >
          <View className="mt-8 gap-2">
            <Text variant="display" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? <Text>{subtitle}</Text> : null}
          </View>
          {error ? (
            <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
              <Text className="text-ink">{error}</Text>
            </View>
          ) : null}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
