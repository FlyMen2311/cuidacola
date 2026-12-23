import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Question, useAsked } from '../../components/ui/question';
import { Text } from '../../components/ui/text';
import { REASONS, type Reason, sendReport } from './api';
import { ReasonPicker } from './reason-picker';

/** A quiet way to tell us something went wrong with the other person. */
export function ReportSection({ id }: { id: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const { question, back } = useAsked(open && !sent);

  if (sent) {
    return (
      <View ref={back} tabIndex={-1} className="outline-none">
        <Text className="text-sm">{t('reports.thanks')}</Text>
      </View>
    );
  }
  if (!open) {
    return (
      <Button ref={back} variant="ghost" label={t('reports.open')} onPress={() => setOpen(true)} />
    );
  }

  const submit = async () => {
    if (!reason) return setFailure('reportNoReason');
    setBusy(true);
    const failed = await sendReport(id, reason, details.trim() || null);
    setFailure(failed);
    if (!failed || failed === 'alreadyReported') setSent(true);
    setBusy(false);
  };

  return (
    <Question
      ref={question}
      className="rounded-card bg-surface p-4 shadow-card"
      says={
        <Text variant="title" accessibilityRole="header">
          {t('reports.title')}
        </Text>
      }
    >
      <ReasonPicker
        label={t('reports.title')}
        options={REASONS.map((one) => ({ value: one, label: t(`reports.reason.${one}`) }))}
        value={reason}
        onChange={setReason}
      />
      <Field
        box="short"
        accessibilityLabel={t('reports.details')}
        placeholder={t('reports.details')}
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={1000}
      />
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      <Actions primary={<Button label={t('reports.send')} loading={busy} onPress={submit} />} />
      <Text className="text-sm">{t('reports.private')}</Text>
    </Question>
  );
}
