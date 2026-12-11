import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { authClient } from '../features/auth/client';
import { useThemeColor } from '../hooks/use-theme-color';

export default function Account() {
  const { t } = useTranslation();
  const router = useRouter();
  // Set by the server when a verification link is expired or already used.
  const { error: linkError } = useLocalSearchParams<{ error?: string }>();
  const { data, isPending, error, refetch } = authClient.useSession();
  const [leaving, setLeaving] = useState(false);
  const forest = useThemeColor('forest');

  if (isPending) {
    return (
      <Screen title={t('common.loading')}>
        <ActivityIndicator size="large" color={forest} />
      </Screen>
    );
  }
  // A failed request is not the same as being signed out.
  if (error) {
    return (
      <Screen title={t('account.unavailable')} error={t('errors.offline')}>
        <Button label={t('common.retry')} onPress={() => refetch()} />
      </Screen>
    );
  }
  if (!data) {
    return <Redirect href={linkError ? '/sign-in?expired=1' : '/sign-in'} />;
  }

  return (
    <Screen title={t('account.title', { name: data.user.name })} subtitle={t('account.subtitle')}>
      <View className="flex-row items-center gap-4 rounded-card bg-surface p-4 shadow-sm">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-sun">
          <Text variant="title">{data.user.name.trim().charAt(0).toUpperCase()}</Text>
        </View>
        <View className="flex-1">
          <Text variant="title">{data.user.name}</Text>
          <Text className="text-sm">{data.user.email}</Text>
        </View>
      </View>
      <Button
        label={t('account.signOut')}
        loading={leaving}
        onPress={async () => {
          setLeaving(true);
          await authClient.signOut();
          router.replace('/');
        }}
      />
    </Screen>
  );
}
