import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { Screen } from '../components/screen';
import { EmptyState, ErrorState, Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { useAdminAccess } from '../features/admin/api';
import { authClient } from '../features/auth/client';
import { errorKey } from '../features/auth/errors';
import { signInSchema } from '../features/auth/schemas';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { useDesktop } from '../hooks/use-desktop';

export const generateMetadata = () => noindex('Panel de administración');

/** The administration panel is for a desktop browser: there is nothing of it on the phone app. */
export default function Admin() {
  if (Platform.OS !== 'web') return <Redirect href="/" />;
  return <SignedIn back="/account">{(me) => <Panel email={me.account.email} />}</SignedIn>;
}

function NeedsDesktop() {
  const { t } = useTranslation();
  return (
    <Screen back="/account" title={t('admin.title')}>
      <EmptyState title={t('admin.desktopTitle')} text={t('admin.desktopText')} />
    </Screen>
  );
}

function Panel({ email }: { email: string }) {
  const { t } = useTranslation();
  const { access, reload } = useAdminAccess();
  const desktop = useDesktop();

  if (access === 'loading') {
    return (
      <Screen back="/account" title={t('admin.title')}>
        <Loading />
      </Screen>
    );
  }
  // Not an administrator: the server says nothing, and neither does the screen.
  if (access === 'notAdmin') return <Redirect href="/" />;
  if (access === 'offline') {
    return (
      <Screen back="/account" title={t('admin.title')}>
        <ErrorState message={t('errors.offline')} retry={reload} />
      </Screen>
    );
  }
  // Said only to an administrator: anyone else has been sent away already.
  if (!desktop) return <NeedsDesktop />;
  if (access === 'signInAgain') return <SignInAgain email={email} onDone={reload} />;

  return (
    <Screen back="/account" title={t('admin.title')} subtitle={t('admin.subtitle')}>
      <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.disputes')}
        </Text>
        <Text>{t('admin.noDisputes')}</Text>
      </View>
    </Screen>
  );
}

/** The panel decides about people's money: a session left open is not enough, the password is asked again. */
function SignInAgain({ email, onDone }: { email: string; onDone: () => Promise<void> }) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(signInSchema.pick({ password: true })),
    defaultValues: { password: '' },
  });
  const confirm = handleSubmit(async ({ password }) => {
    try {
      const { error } = await authClient.signIn.email({ email, password });
      if (error) return setFailure(errorKey(error));
    } catch {
      return setFailure('offline');
    }
    setFailure(null);
    await onDone();
  });
  return (
    <Screen
      back="/account"
      title={t('admin.title')}
      subtitle={t('admin.signInAgain')}
      error={failure && t(`errors.${failure}`)}
    >
      <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
        <TextField
          control={control}
          name="password"
          label={t('fields.password')}
          secureTextEntry
          autoComplete="current-password"
          onSubmitEditing={() => confirm()}
        />
        <Button label={t('admin.enter')} onPress={confirm} loading={formState.isSubmitting} />
      </View>
    </Screen>
  );
}
