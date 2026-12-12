import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../../components/screen';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { useDesktop } from '../../hooks/use-desktop';
import { authClient } from '../auth/client';
import { errorKey } from '../auth/errors';
import { signInSchema } from '../auth/schemas';
import { useAdminAccess } from './api';

/**
 * Everything that has to be true before the panel shows anything: the person is an administrator, is on
 * a desktop browser and signed in a moment ago. Anyone else is sent away without being told it exists.
 */
export function AdminGate({ email, children }: { email: string; children: ReactNode }) {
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
  if (!desktop) {
    return (
      <Screen back="/account" title={t('admin.title')}>
        <EmptyState title={t('admin.desktopTitle')} text={t('admin.desktopText')} />
      </Screen>
    );
  }
  if (access === 'signInAgain') return <SignInAgain email={email} onDone={reload} />;
  return <>{children}</>;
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
