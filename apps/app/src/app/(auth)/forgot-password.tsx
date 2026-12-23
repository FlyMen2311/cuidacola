import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { CheckYourMail } from '../../features/auth/check-your-mail';
import { appLink, authClient } from '../../features/auth/client';
import { nextPath } from '../../features/auth/next';
import { forgotSchema } from '../../features/auth/schemas';
import { useSubmit } from '../../features/auth/use-submit';
import { noindex } from '../../features/seo/site';

export const generateMetadata = () => noindex('Recuperar contraseña');

export default function ForgotPassword() {
  const { t } = useTranslation();
  const router = useRouter();
  const { next } = useLocalSearchParams<{ next?: string }>();
  // Where they were going, if they came from there (spec 038).
  const goingTo = next && String(nextPath(next, '/account'));
  const { error, submit } = useSubmit();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [correcting, setCorrecting] = useState(false);
  const { control, handleSubmit, formState, setFocus } = useForm({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const request = (email: string) =>
    authClient.requestPasswordReset({
      email,
      redirectTo: appLink(
        goingTo ? `/reset-password?next=${encodeURIComponent(goingTo)}` : '/reset-password',
      ),
    });
  const send = handleSubmit(({ email }) =>
    submit(
      () => request(email),
      () => setSentTo(email),
    ),
  );
  const toSignIn = () =>
    router.replace({ pathname: '/sign-in', params: goingTo ? { next: goingTo } : {} });

  // Back from «Corregir el correo», once the form is on the screen again.
  useEffect(() => {
    if (!correcting) return;
    setFocus('email');
    setCorrecting(false);
  }, [correcting, setFocus]);

  if (sentTo) {
    return (
      <CheckYourMail
        art={<PetBadge kind="cat" size={72} tone="soft" />}
        title={t('forgot.title')}
        body={t('forgot.sentBody', { email: sentTo })}
        again={t('forgot.resent')}
        onResend={() => request(sentTo)}
        onSignIn={toSignIn}
        onCorrect={() => {
          setSentTo(null);
          setCorrecting(true);
        }}
      />
    );
  }

  return (
    <Screen
      split
      art={<PetBadge kind="cat" size={72} tone="soft" />}
      title={t('forgot.title')}
      subtitle={t('forgot.subtitle')}
      error={error && t(`errors.${error}`)}
    >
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
        onSubmitEditing={() => send()}
      />
      <Button label={t('forgot.submit')} onPress={send} loading={formState.isSubmitting} />
      <Button variant="ghost" label={t('common.goToSignIn')} onPress={toSignIn} />
    </Screen>
  );
}
