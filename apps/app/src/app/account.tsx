import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { authClient } from '../features/auth/client';

export default function Account() {
  const { t } = useTranslation();
  const router = useRouter();
  // Set by the server when a verification link is expired or already used.
  const { error } = useLocalSearchParams<{ error?: string }>();
  const { data, isPending } = authClient.useSession();

  if (isPending) return <Screen title={t('common.loading')}>{null}</Screen>;
  if (!data) {
    return <Redirect href={error ? '/sign-in?expired=1' : '/sign-in'} />;
  }

  return (
    <Screen title={t('account.title', { name: data.user.name })} subtitle={t('account.subtitle')}>
      <Button
        label={t('account.signOut')}
        onPress={async () => {
          await authClient.signOut();
          router.replace('/');
        }}
      />
      <Button variant="ghost" label={t('common.back')} onPress={() => router.replace('/')} />
    </Screen>
  );
}
