import { useRouter } from 'expo-router';
import Flag from 'lucide-react-native/icons/flag';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View, type ViewInstance } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Menu } from '../../components/ui/menu';
import { Text } from '../../components/ui/text';
import { authClient } from '../auth/client';
import { REVIEW_DAYS } from '../reviews/review-days';
import { ReasonPicker } from './reason-picker';
import { sendProfileReport, sendReplyReport, sendReviewReport } from './send-text-report';
import {
  needsDetails,
  PROFILE_REASONS,
  type ProfileReason,
  REPLY_REASONS,
  REVIEW_REASONS,
  type ReviewReason,
  type TextReport,
  textReportProblem,
} from './text-report';

type About = 'reply' | 'review' | 'profile';

/**
 * The three dots of something published, and the form that opens from them (spec 020, D5). They are two
 * pieces because the dots go next to the title and the form under the text.
 */
export function useReport(about: About, id: string, label: string) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const form = { open, onClose: () => setOpen(false) };
  return {
    menu: (
      <Menu
        label={t('common.moreOptions', { about: label })}
        items={[
          {
            key: 'report',
            label: t(`textReport.open.${about}`),
            icon: Flag,
            onPress: () => setOpen(true),
          },
        ]}
      />
    ),
    form: {
      // Says that an answer to a review should not be there (spec 016, amendment A).
      reply: (
        <TextReportForm
          {...form}
          about="reply"
          reasons={REPLY_REASONS}
          send={(report) => sendReplyReport(id, report)}
        />
      ),
      // Says that a review should not be there (spec 017).
      review: (
        <TextReportForm
          {...form}
          about="review"
          reasons={REVIEW_REASONS}
          send={(report) => sendReviewReport(id, report)}
        />
      ),
      // Says that the public profile of a sitter should not be as it is (spec 018).
      profile: (
        <TextReportForm
          {...form}
          about="profile"
          reasons={PROFILE_REASONS}
          send={(report) => sendProfileReport(id, report)}
        />
      ),
    }[about],
  };
}

/**
 * Not reasons to report it here, but people look for them: they explain what to do instead, and are
 * never sent. Not agreeing with a rating (spec 017, D8), or how a sitter behaved (spec 018, story 1).
 */
const ELSEWHERE = { review: 'disagree', profile: 'behaviour', reply: null } as const;
type Elsewhere = 'disagree' | 'behaviour';
const isElsewhere = (reason: string | null): reason is Elsewhere =>
  reason === 'disagree' || reason === 'behaviour';

/**
 * Reports a published text without leaving the page. With an account it takes a reason; without one,
 * also a name and an email to answer to.
 */
function TextReportForm<Reason extends ReviewReason | ProfileReason>({
  about,
  open,
  onClose,
  reasons,
  send,
}: {
  about: About;
  open: boolean;
  onClose: () => void;
  reasons: readonly Reason[];
  send: (report: TextReport<Reason> & { reason: Reason }) => Promise<string | null>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const session = authClient.useSession();
  const top = useRef<ViewInstance>(null);
  // It opens away from the menu, which gives the focus back to its dots: whoever uses the keyboard is taken to it.
  useEffect(() => {
    if (open && Platform.OS === 'web') top.current?.focus();
  }, [open]);
  const [reason, setReason] = useState<Reason | Elsewhere | null>(null);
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
  if (!open) return null;

  const contact = asked || (!session.isPending && !session.data) ? { name, email } : null;

  const choose = (one: Reason | Elsewhere) => {
    setReason(one);
    setFailure(null);
  };

  const submit = async () => {
    if (isElsewhere(reason)) return;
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

  const elsewhere = ELSEWHERE[about];
  const choices: (Reason | Elsewhere)[] = elsewhere ? [...reasons, elsewhere] : [...reasons];
  const detailsLabel = t(needsDetails(reason) ? 'textReport.detailsNeeded' : 'textReport.details');

  return (
    <View
      ref={top}
      tabIndex={-1}
      className="mt-2 gap-3 rounded-field bg-surface p-3 outline-none web:scroll-my-24"
    >
      <Text variant="label">{t(`textReport.title.${about}`)}</Text>
      <ReasonPicker
        label={t(`textReport.title.${about}`)}
        options={choices.map((one) => ({
          value: one,
          label: t(`textReport.reason.${one as ReviewReason | ProfileReason | Elsewhere}`),
        }))}
        value={reason}
        onChange={choose}
      />
      {isElsewhere(reason) ? (
        <>
          <Text accessibilityRole="alert" className="text-sm text-ink">
            {t(`textReport.${reason}`, { days: REVIEW_DAYS })}
          </Text>
          {reason === 'behaviour' ? (
            <Actions
              primary={
                <Button
                  variant="soft"
                  label={t('textReport.toBookings')}
                  onPress={() => router.navigate('/bookings')}
                />
              }
            />
          ) : null}
          <Button variant="ghost" label={t('textReport.cancel')} onPress={onClose} />
        </>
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
          <Actions
            primary={<Button label={t('textReport.send')} loading={busy} onPress={submit} />}
            secondary={<Button variant="ghost" label={t('textReport.cancel')} onPress={onClose} />}
          />
        </>
      )}
      {isElsewhere(reason) ? null : (
        <Text className="text-sm">
          {t(about === 'profile' ? 'textReport.privateProfile' : 'textReport.private')}
        </Text>
      )}
    </View>
  );
}
