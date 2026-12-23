import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { Checkbox } from '../../components/ui/checkbox';
import { FormErrors } from '../../components/ui/form-errors';
import { TextField } from '../../components/ui/text-field';
import { signUp } from '../../features/auth/client';
import { GoogleButton } from '../../features/auth/google-button';
import { nextPath } from '../../features/auth/next';
import { signUpSchema } from '../../features/auth/schemas';
import { useSubmit } from '../../features/auth/use-submit';
import { page } from '../../features/seo/site';

export const generateMetadata = () => page('Crear cuenta');

export default function SignUp() {
  const { t } = useTranslation();
  const router = useRouter();
  const { intent, next } = useLocalSearchParams<{ intent?: string; next?: string }>();
  // Where they were going, if they came from there (spec 036).
  const goingTo = next && String(nextPath(next, '/account'));
  const signInHref = { pathname: '/sign-in', params: goingTo ? { next: goingTo } : {} } as const;
  const { error, submit } = useSubmit();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [googleFailed, setGoogleFailed] = useState(false);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '', isAdult: false, acceptTerms: false },
  });

  const send = handleSubmit((values) =>
    submit(
      () => signUp(values, intent === 'sitter' ? intent : undefined, goingTo),
      () => setSentTo(values.email),
    ),
  );

  if (sentTo) {
    return (
      <Screen
        split
        art={<PetBadge kind="dog" size={72} tone="sun" />}
        title={t('signUp.sentTitle')}
        subtitle={t('signUp.sentBody', { email: sentTo })}
      >
        <Button label={t('common.goToSignIn')} onPress={() => router.replace(signInHref)} />
      </Screen>
    );
  }

  return (
    <Screen
      split
      art={<PetBadge kind="dog" size={72} tone="sun" />}
      title={t('signUp.title')}
      subtitle={t('signUp.subtitle')}
      error={googleFailed ? t('errors.googleFailed') : null}
    >
      <GoogleButton
        next={goingTo || '/account'}
        intent={intent === 'sitter' ? intent : undefined}
        onFailure={() => setGoogleFailed(true)}
      />
      <TextField control={control} name="name" label={t('fields.name')} autoComplete="given-name" />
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
        hint={t('fields.passwordHint')}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={() => send()}
      />
      <Checkbox control={control} name="isAdult" label={t('signUp.isAdult')} />
      <Checkbox control={control} name="acceptTerms" label={t('signUp.acceptTerms')} />
      <FormErrors errors={formState.errors} failure={error} />
      <Button label={t('signUp.submit')} onPress={send} loading={formState.isSubmitting} />
      <Button
        variant="ghost"
        label={t('signUp.haveAccount')}
        onPress={() => router.replace(signInHref)}
      />
    </Screen>
  );
}
