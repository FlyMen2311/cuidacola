import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { useAsked } from '../../components/ui/question';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { ReasonPicker } from '../reports/reason-picker';
import type { ProfileReason, ReviewReason } from '../reports/text-report';
import { ConfirmDecision } from './confirm-decision';

/** One block of the file of a reported text. */
export function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** What people say about it, without who they are. */
export function Reports({
  reports,
}: {
  reports: {
    reason: string;
    details: string | null;
    withAccount: boolean;
    bySubject?: boolean;
    open: boolean;
    createdAt: string;
  }[];
}) {
  const { t } = useTranslation();
  return (
    <Card title={t('admin.texts.reports', { count: reports.length })}>
      {reports.map((one) => (
        <View key={`${one.createdAt}${one.reason}`} className="gap-1 rounded-control bg-mist p-3">
          <Text className="font-semibold text-ink">
            {t(`textReport.reason.${one.reason as ReviewReason | ProfileReason}`)}
          </Text>
          {one.details ? <Text className="text-ink">{one.details}</Text> : null}
          {one.bySubject ? (
            <Text className="font-semibold text-ink text-sm">{t('admin.reviews.bySubject')}</Text>
          ) : null}
          <Text className="text-sm">
            {[
              moment(one.createdAt),
              t(one.withAccount ? 'admin.texts.withAccount' : 'admin.texts.noAccount'),
              t(one.open ? 'admin.texts.open' : 'admin.texts.closed'),
            ].join(' · ')}
          </Text>
        </View>
      ))}
    </Card>
  );
}

/** What was decided before, the oldest first. */
export function Decisions({
  decisions,
}: {
  decisions: { title: string; reason: string; decidedAt: string; byMe: boolean }[];
}) {
  const { t } = useTranslation();
  if (decisions.length === 0) return null;
  return (
    <View className="gap-3 rounded-card bg-forest-soft p-4">
      <Text variant="title" accessibilityRole="header">
        {t('admin.texts.decisions')}
      </Text>
      {decisions.map((one) => (
        <View key={one.decidedAt} className="gap-1">
          <Text className="font-semibold text-ink">{one.title}</Text>
          <Text className="text-ink">{one.reason}</Text>
          <Text className="text-sm">
            {`${moment(one.decidedAt)} · ${t(one.byMe ? 'admin.texts.byMe' : 'admin.texts.byOther')}`}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Why this person has nothing to decide here. */
export const LeaveIt = ({ text }: { text: string }) => (
  <Text accessibilityRole="alert" className="rounded-control bg-coral-soft p-3 text-ink">
    {text}
  </Text>
);

/** Refusals that mean that what is on screen is not how things are now. */
const OLD = ['replyDecided', 'reviewDecided', 'profileDecided', 'profileChanged'];

export interface DecisionOption<Outcome extends string> {
  value: Outcome;
  label: string;
  /** What will be recorded, to confirm it. */
  recorded: string;
  /** Who will read the reason. */
  hint: string;
  /** Asked when this one is chosen. */
  more?: ReactNode;
}

/** Takes a decision with its reason, and asks again before saving it for good. */
export function DecisionForm<Outcome extends string>({
  options,
  problem,
  send,
  onDecided,
}: {
  options: DecisionOption<Outcome>[];
  /** What else is missing for this outcome, as a key under `errors`. */
  problem?: (outcome: Outcome) => string | null;
  send: (outcome: Outcome, reason: string) => Promise<string | null>;
  onDecided: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const only = options.length === 1 ? options[0] : undefined;
  const [outcome, setOutcome] = useState<Outcome | null>(only?.value ?? null);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const { question, back } = useAsked(confirming);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const chosen = options.find((one) => one.value === outcome);

  const begin = () => {
    if (!outcome) return setFailure('replyOutcome');
    const missing = problem?.(outcome) ?? (reason.trim().length < 20 ? 'decisionReason' : null);
    setFailure(missing);
    if (!missing) setConfirming(true);
  };
  const save = async () => {
    if (!outcome) return;
    setBusy(true);
    const failed = await send(outcome, reason.trim());
    setFailure(failed);
    // The question stays until the decision is seen: the button that opened it does not come back for a moment.
    if (!failed || OLD.includes(failed)) await onDecided();
    setBusy(false);
    setConfirming(false);
  };

  return (
    <Card title={t('admin.texts.decision')}>
      <ReasonPicker
        label={t('admin.texts.decision')}
        options={options}
        value={outcome}
        onChange={(one) => {
          setOutcome(one);
          setFailure(null);
          setConfirming(false);
        }}
      />
      {chosen?.more}
      <Field
        box="short"
        accessibilityLabel={t('admin.texts.reasonLabel')}
        placeholder={t('admin.texts.reasonLabel')}
        value={reason}
        onChangeText={(text) => {
          setReason(text);
          setConfirming(false);
        }}
        multiline
        maxLength={2000}
      />
      {chosen ? <Text className="text-sm">{chosen.hint}</Text> : null}
      <Text className="font-semibold text-ink text-sm">{t('admin.texts.noNames')}</Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      {confirming && chosen ? (
        <ConfirmDecision
          ref={question}
          says={t('admin.texts.confirm', { outcome: chosen.recorded })}
          yes={t('admin.texts.confirmYes')}
          no={t('admin.texts.confirmNo')}
          busy={busy}
          onYes={save}
          onNo={() => setConfirming(false)}
        />
      ) : (
        <Actions primary={<Button ref={back} label={t('admin.texts.now')} onPress={begin} />} />
      )}
    </Card>
  );
}
