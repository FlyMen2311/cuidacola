import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { authClient } from '../../features/auth/client';
import { nextPath } from '../../features/auth/next';
import { resetSchema } from '../../features/auth/schemas';
import { useSubmit } from '../../features/auth/use-submit';
import { noindex } from '../../features/seo/site';
import { useHydrated } from '../../hooks/use-hydrated';

export const generateMetadata = () => noindex('Nueva contraseña');

export default function ResetPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { token, next } = useLocalSearchParams<{ token?: string; next?: string }>();
  // Where they were going, if they came from there (spec 038).
  const onward = next ? { next: String(nextPath(next, '/account')) } : {};
  const hydrated = useHydrated();
  const { error, submit } = useSubmit();
  const [done, setDone] = useState(false);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: '' },
  });

  const send = handleSubmit(({ password }) =>
    submit(
      () => authClient.resetPassword({ newPassword: password, token }),
      () => setDone(true),
    ),
  );

  const another = (
    <Button
      label={t('reset.again')}
      onPress={() => router.replace({ pathname: '/forgot-password', params: onward })}
    />
  );

  if (done) {
    return (
      <Screen split art={<PetBadge kind="dog" size={72} tone="soft" />} title={t('reset.done')}>
        <Button
          label={t('common.goToSignIn')}
          onPress={() => router.replace({ pathname: '/sign-in', params: onward })}
        />
      </Screen>
    );
  }

  // The link has not been read yet: do not call it invalid.
  if (!hydrated) {
    return (
      <Screen split art={<PetBadge kind="dog" size={72} tone="soft" />} title={t('common.loading')}>
        {null}
      </Screen>
    );
  }

  // Used, or grown old, while they were here: trying again is of no use. Told as an alert, so it is heard.
  if (error === 'linkExpired') {
    return (
      <Screen
        split
        art={<PetBadge kind="dog" size={72} tone="soft" />}
        title={t('reset.title')}
        error={t('reset.invalid')}
      >
        {another}
      </Screen>
    );
  }

  if (!token) {
    return (
      <Screen split art={<PetBadge kind="dog" size={72} tone="soft" />} title={t('reset.invalid')}>
        {another}
      </Screen>
    );
  }

  return (
    <Screen
      split
      art={<PetBadge kind="dog" size={72} tone="soft" />}
      title={t('reset.title')}
      error={error && t(`errors.${error}`)}
    >
      <TextField
        control={control}
        name="password"
        label={t('fields.newPassword')}
        hint={t('fields.passwordHint')}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={() => send()}
      />
      <Button label={t('reset.submit')} onPress={send} loading={formState.isSubmitting} />
    </Screen>
  );
}
