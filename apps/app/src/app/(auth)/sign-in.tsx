import { zodResolver } from '@hookform/resolvers/zod';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { appLink, authClient } from '../../features/auth/client';
import { GoogleButton } from '../../features/auth/google-button';
import { nextPath } from '../../features/auth/next';
import { signInSchema } from '../../features/auth/schemas';
import { useSubmit } from '../../features/auth/use-submit';
import { page } from '../../features/seo/site';
import { useHydrated } from '../../hooks/use-hydrated';

export const generateMetadata = () => page('Entrar');

export default function SignIn() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ expired?: string; next?: string; error?: string }>();
  const { error, submit } = useSubmit();
  const session = authClient.useSession();
  const hydrated = useHydrated();
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });

  const send = handleSubmit((values) =>
    submit(
      () =>
        authClient.signIn.email({
          ...values,
          callbackURL: appLink(String(nextPath(params.next, '/account'))),
        }),
      // The session arrives a moment after the answer; the redirect below waits for it.
      () => {},
    ),
  );
  const [googleFailed, setGoogleFailed] = useState(false);
  // Google sends them back here with a code when it did not work.
  const fromGoogle = params.error === 'account_not_linked' ? 'notLinked' : 'googleFailed';
  const shown =
    error ??
    (hydrated && params.expired ? 'linkExpired' : null) ??
    (hydrated && (googleFailed || params.error) ? fromGoogle : null);

  // Moving on before the session is known would bounce straight back here.
  if (session.data) return <Redirect href={nextPath(params.next, '/account')} />;

  return (
    <Screen
      split
      art={<PetBadge kind="cat" size={72} tone="coral" />}
      title={t('signIn.title')}
      subtitle={t('signIn.subtitle')}
      error={shown && t(`errors.${shown}`)}
    >
      <GoogleButton
        next={String(nextPath(params.next, '/account'))}
        onFailure={() => setGoogleFailed(true)}
      />
      <TextField
        control={control}
        name="email"
        label={t('fields.email')}
        placeholder={t('fields.emailPlaceholder')}
        keyboardType="email-address"
        autoCorrect={false}
        spellCheck={false}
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
        onPress={() =>
          router.push({
            pathname: '/forgot-password',
            params: params.next ? { next: params.next } : {},
          })
        }
      />
      <Button
        variant="ghost"
        label={t('signIn.noAccount')}
        onPress={() =>
          router.replace({ pathname: '/sign-up', params: params.next ? { next: params.next } : {} })
        }
      />
    </Screen>
  );
}
