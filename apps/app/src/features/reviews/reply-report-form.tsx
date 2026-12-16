import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Text } from '../../components/ui/text';
import { authClient } from '../auth/client';
import { ReasonPicker } from '../reports/reason-picker';
import { sendReplyReport } from './api';
import { REPLY_REASONS, type ReplyReason, replyReportProblem } from './reply-report';

/**
 * Says that an answer should not be there, without leaving the page. With an account it takes a
 * reason; without one, also a name and an email to answer to (spec 016, amendment A).
 */
export function ReplyReportForm({ id, label }: { id: string; label: string }) {
  const { t } = useTranslation();
  const session = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReplyReason | null>(null);
  const [details, setDetails] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  // The session may have ended since the page was opened; then the API asks who it is.
  const [asked, setAsked] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState<'thanks' | 'already' | null>(null);
  const [busy, setBusy] = useState(false);

  if (sent) {
    return (
      <Text accessibilityRole="alert" className="text-sm text-ink">
        {t(`replyReport.${sent}`)}
      </Text>
    );
  }
  if (!open) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('replyReport.openLabel', { answer: label })}
        onPress={() => setOpen(true)}
        className="min-h-11 justify-center self-start"
      >
        <Text className="text-sm underline">{t('replyReport.open')}</Text>
      </Pressable>
    );
  }

  const contact = asked || (!session.isPending && !session.data) ? { name, email } : null;

  const submit = async () => {
    const problem = replyReportProblem({ reason, details, contact });
    setFailure(problem);
    if (problem || !reason) return;
    setBusy(true);
    const result = await sendReplyReport(id, { reason, details, contact });
    setBusy(false);
    if (result === null) return setSent('thanks');
    if (result === 'alreadyReported') return setSent('already');
    if (result === 'reportContact') setAsked(true);
    setFailure(result);
  };

  return (
    <View className="mt-2 gap-3 rounded-2xl bg-surface p-3">
      <Text variant="label">{t('replyReport.title')}</Text>
      <ReasonPicker
        label={t('replyReport.title')}
        options={REPLY_REASONS.map((one) => ({
          value: one,
          label: t(`replyReport.reason.${one}`),
        }))}
        value={reason}
        onChange={setReason}
      />
      <Field
        box="short"
        accessibilityLabel={t(
          reason === 'other' ? 'replyReport.detailsNeeded' : 'replyReport.details',
        )}
        placeholder={t(reason === 'other' ? 'replyReport.detailsNeeded' : 'replyReport.details')}
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={1000}
      />
      {contact ? (
        <View className="gap-3">
          <View className="gap-1">
            <Text variant="label">{t('fields.name')}</Text>
            <Field
              accessibilityLabel={t('fields.name')}
              value={name}
              onChangeText={setName}
              autoComplete="name"
              maxLength={100}
            />
          </View>
          <View className="gap-1">
            <Text variant="label">{t('fields.email')}</Text>
            <Field
              accessibilityLabel={t('fields.email')}
              placeholder={t('fields.emailPlaceholder')}
              value={email}
              onChangeText={setEmail}
              autoComplete="email"
              autoCapitalize="none"
              keyboardType="email-address"
              maxLength={254}
            />
          </View>
          <Text className="text-sm">{t('replyReport.contact')}</Text>
        </View>
      ) : null}
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      <Button label={t('replyReport.send')} loading={busy} onPress={submit} />
      <Button variant="ghost" label={t('replyReport.cancel')} onPress={() => setOpen(false)} />
      <Text className="text-sm">{t('replyReport.private')}</Text>
    </View>
  );
}
