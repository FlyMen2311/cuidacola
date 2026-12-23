import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { appLink, authClient, type Intent } from './client';
import { GoogleMark } from './google-mark';

/** Set where the server has Google credentials; without them the button would only fail. */
export const googleOffered = process.env.EXPO_PUBLIC_GOOGLE_SIGN_IN === 'true';

/**
 * Sign in or sign up with Google, above the email form. Someone new lands on the profile with what
 * they came for already chosen; someone returning, where they were going.
 */
export function GoogleButton({
  next,
  intent,
  onFailure,
}: {
  next: string;
  intent?: Intent;
  onFailure: () => void;
}) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  if (!googleOffered) return null;

  const go = async () => {
    setBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: appLink(next),
        // Someone new completes the profile first, and goes on from there.
        newUserCallbackURL: appLink(
          intent ? `/profile?intent=${intent}` : `/profile?next=${encodeURIComponent(next)}`,
        ),
        errorCallbackURL: appLink(`/sign-in?next=${encodeURIComponent(next)}`),
      });
      if (result.error) onFailure();
    } catch {
      onFailure();
    }
    setBusy(false);
  };

  return (
    <View className="gap-3">
      <Button
        variant="neutral"
        icon={<GoogleMark />}
        label={t('auth.google')}
        onPress={go}
        loading={busy}
      />
      <View className="flex-row items-center gap-3">
        <View className="h-px flex-1 bg-line" />
        <Text className="text-sm">{t('auth.or')}</Text>
        <View className="h-px flex-1 bg-line" />
      </View>
    </View>
  );
}
