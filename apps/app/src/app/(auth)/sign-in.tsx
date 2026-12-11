import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { appLink, authClient } from '../../features/auth/client';
import { signInSchema } from '../../features/auth/schemas';
import { useSubmit } from '../../features/auth/use-submit';
import { useHydrated } from '../../hooks/use-hydrated';

export default function SignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ expired?: string }>();
  const { error, submit } = useSubmit();
  const hydrated = useHydrated();
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const send = handleSubmit((values) =>
    submit(
      () => authClient.signIn.email({ ...values, callbackURL: appLink('/account') }),
      () => router.replace('/account'),
    ),
  );
  const shown = error ?? (hydrated && params.expired ? 'linkExpired' : null);

  return (
    <Screen
      art={<PetBadge kind="cat" size={72} tone="coral" />}
      title={t('signIn.title')}
      subtitle={t('signIn.subtitle')}
      error={shown && t(`errors.${shown}`)}
    >
      <TextField
        control={control}
        name="email"
        label={t('fields.email')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
      />
      <TextField
        control={control}
        name="password"
        label={t('fields.password')}
        secureTextEntry
        autoComplete="current-password"
        onSubmitEditing={() => send()}
      />
      <Button label={t('signIn.submit')} onPress={send} loading={formState.isSubmitting} />
      <Button
        variant="ghost"
        label={t('signIn.forgot')}
        onPress={() => router.push('/forgot-password')}
      />
      <Button
        variant="ghost"
        label={t('signIn.noAccount')}
        onPress={() => router.replace('/sign-up')}
      />
    </Screen>
  );
}
