import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Text } from '../../components/ui/text';
import { authClient } from '../auth/client';
import { ReasonPicker } from '../reports/reason-picker';
import { sendReplyReport, sendReviewReport } from './api';
import { REVIEW_DAYS } from './review-days';
import {
  needsDetails,
  REPLY_REASONS,
  REVIEW_REASONS,
  type ReviewReason,
  type TextReport,
  textReportProblem,
} from './text-report';

/** Says that an answer to a review should not be there (spec 016, amendment A). */
export function ReplyReportForm({ id, label }: { id: string; label: string }) {
  return (
    <TextReportForm
      about="reply"
      label={label}
      reasons={REPLY_REASONS}
      send={(report) => sendReplyReport(id, report)}
    />
  );
}

/** Says that a review should not be there (spec 017). */
export function ReviewReportForm({ id, label }: { id: string; label: string }) {
  return (
    <TextReportForm
      about="review"
      label={label}
      reasons={REVIEW_REASONS}
      send={(report) => sendReviewReport(id, report)}
    />
  );
}

/** Not a reason to take a review away: offered to explain why, and never sent (spec 017, D8). */
const DISAGREE = 'disagree';

/**
 * Reports a published text without leaving the page. With an account it takes a reason; without one,
 * also a name and an email to answer to.
 */
function TextReportForm<Reason extends ReviewReason>({
  about,
  label,
  reasons,
  send,
}: {
  about: 'reply' | 'review';
  label: string;
  reasons: readonly Reason[];
  send: (report: TextReport<Reason> & { reason: Reason }) => Promise<string | null>;
}) {
  const { t } = useTranslation();
  const session = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | typeof DISAGREE | null>(null);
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
        {t(sent === 'already' ? `textReport.already.${about}` : 'textReport.thanks')}
      </Text>
    );
  }
  if (!open) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('textReport.openLabel', { text: label })}
        onPress={() => setOpen(true)}
        className="min-h-11 justify-center self-start"
      >
        <Text className="text-sm underline">{t('textReport.open')}</Text>
      </Pressable>
    );
  }

  const contact = asked || (!session.isPending && !session.data) ? { name, email } : null;

  const choose = (one: Reason | typeof DISAGREE) => {
    setReason(one);
    setFailure(null);
  };

  const submit = async () => {
    if (reason === DISAGREE) return;
    const problem = textReportProblem({ reason, details, contact });
    setFailure(problem);
    if (problem || !reason) return;
    setBusy(true);
    const result = await send({ reason, details, contact });
    setBusy(false);
    if (result === null) return setSent('thanks');
    if (result === 'alreadyReported') return setSent('already');
    if (result === 'reportContact') setAsked(true);
    setFailure(result);
  };

  const choices: (Reason | typeof DISAGREE)[] =
    about === 'review' ? [...reasons, DISAGREE] : [...reasons];
  const detailsLabel = t(needsDetails(reason) ? 'textReport.detailsNeeded' : 'textReport.details');

  return (
    <View className="mt-2 gap-3 rounded-2xl bg-surface p-3">
      <Text variant="label">{t(`textReport.title.${about}`)}</Text>
      <ReasonPicker
        label={t(`textReport.title.${about}`)}
        options={choices.map((one) => ({
          value: one,
          label: t(`textReport.reason.${one as ReviewReason | typeof DISAGREE}`),
        }))}
        value={reason}
        onChange={choose}
      />
      {reason === DISAGREE ? (
        <Text accessibilityRole="alert" className="text-sm text-ink">
          {t('textReport.disagree', { days: REVIEW_DAYS })}
        </Text>
      ) : (
        <>
          <Field
            box="short"
            accessibilityLabel={detailsLabel}
            placeholder={detailsLabel}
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
              <Text className="text-sm">{t('textReport.contact')}</Text>
            </View>
          ) : null}
          {failure ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${failure}`)}
            </Text>
          ) : null}
          <Button label={t('textReport.send')} loading={busy} onPress={submit} />
        </>
      )}
      <Button variant="ghost" label={t('textReport.cancel')} onPress={() => setOpen(false)} />
      {reason === DISAGREE ? null : <Text className="text-sm">{t('textReport.private')}</Text>}
    </View>
  );
}
