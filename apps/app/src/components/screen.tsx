import { type Href, useRouter } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useThemeColor } from '../hooks/use-theme-color';
import { PressableScale, Rise } from './motion';
import { SafeArea } from './ui/safe-area';
import { Text } from './ui/text';

type Props = {
  title: string;
  subtitle?: string;
  error?: string | null;
  art?: ReactNode;
  /** Where the back button leads; the welcome screen by default. */
  back?: Href | null;
  children: ReactNode;
};

/** Layout shared by the form screens: one title, one column, errors in one place. */
export function Screen({ title, subtitle, error, art, back = '/', children }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const ink = useThemeColor('ink');

  return (
    <SafeArea className="flex-1 bg-cream" edges={back === null ? ['top'] : undefined}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="w-full max-w-md grow self-center gap-4 p-5 md:justify-center"
        >
          <View className="flex-row">
            {back === null ? null : (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t(back === '/' ? 'common.home' : 'common.back')}
                onPress={() => router.dismissTo(back)}
                className="h-11 w-11 items-center justify-center rounded-full bg-surface shadow-sm"
              >
                <ChevronLeft size={22} color={ink} />
              </PressableScale>
            )}
          </View>
          <Rise>
            <View className="gap-2">
              {art}
              <Text variant="headline" accessibilityRole="header">
                {title}
              </Text>
              {subtitle ? <Text>{subtitle}</Text> : null}
            </View>
          </Rise>
          {error ? (
            <Rise>
              <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
                <Text className="text-ink">{error}</Text>
              </View>
            </Rise>
          ) : null}
          <Rise order={1}>
            <View className="gap-4">{children}</View>
          </Rise>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeArea>
  );
}
