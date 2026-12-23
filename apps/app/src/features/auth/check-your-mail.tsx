import { type ReactNode, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { FormErrors } from '../../components/ui/form-errors';
import { Text } from '../../components/ui/text';
import { type Result, useSubmit } from './use-submit';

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
  art: ReactNode;
  title: string;
  /** What was sent and where. */
  body: string;
  /** Said once it is sent again. */
  again: string;
  onResend: () => Promise<Result>;
  onSignIn: () => void;
  onCorrect: () => void;
};

/** A link was sent: what to do while the email comes, and if it does not (specs 037 and 038). */
export function CheckYourMail({ art, title, body, again, onResend, onSignIn, onCorrect }: Props) {
  const { t } = useTranslation();
  const { error, submit } = useSubmit();
  const { left, start } = useWait();
  const [sending, setSending] = useState(false);
  const [sentAgain, setSentAgain] = useState(false);

  async function resend() {
    setSending(true);
    setSentAgain(false);
    await submit(onResend, () => {
      setSentAgain(true);
      start();
    });
    setSending(false);
  }

  return (
    <Screen split art={art} title={title} subtitle={body}>
      <Text>{t('checkMail.where')}</Text>
      <Button label={t('common.goToSignIn')} onPress={onSignIn} />
      <Button
        variant="secondary"
        label={left ? t('checkMail.resendIn', { seconds: left }) : t('checkMail.resend')}
        onPress={resend}
        loading={sending}
        disabled={left > 0}
      />
      <View role="status" aria-live="polite" accessibilityLiveRegion="polite">
        {sentAgain ? <Text className="font-semibold text-forest text-sm">{again}</Text> : null}
      </View>
      <FormErrors failure={error} />
      <Button variant="ghost" label={t('checkMail.correct')} onPress={onCorrect} />
    </Screen>
  );
}
