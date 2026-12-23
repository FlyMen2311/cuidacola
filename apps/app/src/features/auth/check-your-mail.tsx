import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { FormErrors } from '../../components/ui/form-errors';
import { Text } from '../../components/ui/text';
import { resendConfirmation } from './client';
import { useSubmit } from './use-submit';

const WAIT_MS = 60_000;

/** Seconds left to send again. By the clock, not by counting: a phone stops timers in the background. */
function useWait() {
  const [until, setUntil] = useState(0);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(seconds);
      if (!seconds) setUntil(0);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  const start = () => {
    setUntil(Date.now() + WAIT_MS);
    setLeft(WAIT_MS / 1000);
  };
  return { left, start };
}

type Props = {
  email: string;
  /** Where the link comes back to: the same one every time it is sent. */
  link: string;
  onSignIn: () => void;
  onCorrect: () => void;
};

/** After signing up: what to do while the email comes, and if it does not (spec 037). */
export function CheckYourMail({ email, link, onSignIn, onCorrect }: Props) {
  const { t } = useTranslation();
  const { error, submit } = useSubmit();
  const { left, start } = useWait();
  const [sending, setSending] = useState(false);
  const [sentAgain, setSentAgain] = useState(false);

  async function resend() {
    setSending(true);
    setSentAgain(false);
    await submit(
      () => resendConfirmation(email, link),
      () => {
        setSentAgain(true);
        start();
      },
    );
    setSending(false);
  }

  return (
    <Screen
      split
      art={<PetBadge kind="dog" size={72} tone="sun" />}
      title={t('signUp.sentTitle')}
      subtitle={t('signUp.sentBody', { email })}
    >
      <Text>{t('signUp.sentWhere')}</Text>
      <Button label={t('common.goToSignIn')} onPress={onSignIn} />
      <Button
        variant="secondary"
        label={left ? t('signUp.resendIn', { seconds: left }) : t('signUp.resend')}
        onPress={resend}
        loading={sending}
        disabled={left > 0}
      />
      <View role="status" aria-live="polite" accessibilityLiveRegion="polite">
        {sentAgain ? (
          <Text className="font-semibold text-forest text-sm">{t('signUp.resent')}</Text>
        ) : null}
      </View>
      <FormErrors failure={error} />
      <Button variant="ghost" label={t('signUp.correct')} onPress={onCorrect} />
    </Screen>
  );
}
