import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { authClient } from '../features/auth/client';
import { errorKey } from '../features/auth/errors';
import { signInSchema } from '../features/auth/schemas';
import { eraseAccount, fetchMyData } from '../features/profile/api';
import { download } from '../features/profile/download';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

export const generateMetadata = () => noindex('Mis datos');

export default function Data() {
  const { t } = useTranslation();
  return <SignedIn title={t('data.title')}>{(me) => <MyData email={me.account.email} />}</SignedIn>;
}

function MyData({ email }: { email: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { control, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(signInSchema.pick({ password: true })),
    defaultValues: { password: '' },
  });

  const save = async () => {
    setDownloading(true);
    const result = await fetchMyData();
    if ('failure' in result) setFailure(result.failure);
    else {
      setFailure(null);
      await download('cuidacola-mis-datos.json', JSON.stringify(result.data, null, 2));
    }
    setDownloading(false);
  };

  // Signing in again proves it is really them; the server only deletes right after that.
  const erase = handleSubmit(async ({ password }) => {
    try {
      const { error } = await authClient.signIn.email({ email, password });
      if (error) return setFailure(errorKey(error));
    } catch {
      return setFailure('offline');
    }
    const result = await eraseAccount();
    if (result !== 'done') return setFailure(result);
    // Leave first: signing out here would bounce this screen to the sign-in one.
    router.replace('/goodbye');
  });

  return (
    <Screen
      account
      columns={2}
      back="/account"
      title={t('data.title')}
      subtitle={t('data.subtitle')}
      error={failure && t(`errors.${failure}`)}
    >
      <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
        <Text>{t('data.downloadHint')}</Text>
        <Button label={t('data.download')} onPress={save} loading={downloading} />
      </View>

      <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
        <Text>{t('data.deleteHint')}</Text>
        <Text className="text-sm">{t('data.kept')}</Text>
        {confirming ? (
          <>
            <TextField
              control={control}
              name="password"
              label={t('fields.password')}
              hint={t('data.confirm')}
              secureTextEntry
              autoComplete="current-password"
              onSubmitEditing={() => erase()}
            />
            <Button
              variant="danger"
              label={t('data.confirmDelete')}
              onPress={erase}
              loading={formState.isSubmitting}
            />
            <Button
              variant="ghost"
              label={t('data.cancel')}
              onPress={() => {
                reset();
                setFailure(null);
                setConfirming(false);
              }}
            />
          </>
        ) : (
          <Button variant="critical" label={t('data.delete')} onPress={() => setConfirming(true)} />
        )}
      </View>
    </Screen>
  );
}
