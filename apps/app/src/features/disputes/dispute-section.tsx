import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Question, useAsked } from '../../components/ui/question';
import { Text } from '../../components/ui/text';
import { euros } from '../sitter/money';
import {
  askReview,
  moment,
  REASONS,
  type Reason,
  sendDispute,
  sendResponse,
  type useDispute,
} from './api';
import { Evidence } from './evidence';

const MIN = 10;
const MAX = 2000;

/**
 * When the care went wrong: what each side says of the dispute, with the form of whoever can still answer, or
 * the way to open one (spec 010). The money stays held while it is open; this block says so and until when.
 */
export function DisputeSection({
  id,
  disputes,
  onChanged,
}: {
  id: string;
  disputes: ReturnType<typeof useDispute>;
  onChanged: () => void;
}) {
  const { t } = useTranslation();
  const { state, reload } = disputes;
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [text, setText] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { question, back } = useAsked(asking && !state?.dispute);

  if (!state) return null;
  const { dispute } = state;

  const done = async (failed: string | null) => {
    setFailure(failed);
    setBusy(false);
    await reload();
    // After it, so that the form gives way to the dispute and not to the button for a moment.
    if (!failed) {
      setAsking(false);
      setText('');
    }
    onChanged();
  };
  const open = async () => {
    if (!reason) return setFailure('disputeNoReason');
    if (text.trim().length < MIN) return setFailure('disputeTooShort');
    setBusy(true);
    await done(await sendDispute(id, reason, text.trim()));
  };
  const answer = async () => {
    if (text.trim().length < MIN) return setFailure('disputeTooShort');
    setBusy(true);
    await done(await sendResponse(id, text.trim()));
  };

  const field = (label: string) => (
    <Field
      box="tall"
      accessibilityLabel={label}
      placeholder={label}
      value={text}
      onChangeText={setText}
      multiline
      maxLength={MAX}
    />
  );
  const problem = failure ? (
    <Text accessibilityRole="alert" className="text-sm text-danger">
      {t(`errors.${failure}`)}
    </Text>
  ) : null;

  if (dispute) {
    return (
      <View
        ref={back}
        tabIndex={-1}
        className="gap-3 rounded-card bg-surface p-4 shadow-card outline-none web:scroll-my-24"
      >
        <Text variant="title" accessibilityRole="header">
          {t('disputes.title')}
        </Text>
        <Text className="text-sm">{t(dispute.byMe ? 'disputes.byMe' : 'disputes.byThem')}</Text>
        <Text className="font-semibold text-ink">{t(`disputes.reason.${dispute.reason}`)}</Text>
        <Text className="text-ink">{dispute.description}</Text>
        {dispute.response ? (
          <View className="gap-1 rounded-control bg-cream p-3">
            <Text className="text-sm font-semibold text-ink">
              {t(dispute.byMe ? 'disputes.theirVersion' : 'disputes.yourVersion')}
            </Text>
            <Text className="text-ink">{dispute.response}</Text>
          </View>
        ) : null}
        <Evidence
          bookingId={id}
          pictures={state.photos}
          limit={state.photoLimit}
          canChange={state.canChangeEvidence}
          onChanged={reload}
        />
        {state.canRespond ? (
          <>
            <Text className="text-sm">
              {t('disputes.youMayRespond', { date: moment(dispute.respondBy) })}
            </Text>
            {field(t('disputes.yourVersionLabel'))}
            {problem}
            <Actions
              primary={<Button label={t('disputes.respond')} loading={busy} onPress={answer} />}
            />
          </>
        ) : !dispute.response && dispute.status === 'open' ? (
          <Text className="text-sm">
            {new Date(dispute.respondBy) > new Date()
              ? t('disputes.waiting', { date: moment(dispute.respondBy) })
              : t('disputes.noResponse')}
          </Text>
        ) : null}
        {dispute.status === 'open' ? (
          <Text className="text-sm">{t('disputes.review')}</Text>
        ) : state.decision ? (
          <View className="gap-1 rounded-control bg-forest-soft p-3">
            <Text className="text-sm font-semibold text-ink">
              {t(
                state.decision.round === 2 ? 'disputes.decision.final' : 'disputes.decision.title',
              )}
            </Text>
            <Text className="text-ink">{t(`disputes.decision.${state.decision.outcome}`)}</Text>
            {state.decision.refundCents > 0 ? (
              <Text className="text-ink">
                {t('disputes.decision.refunded', { amount: euros(state.decision.refundCents) })}
              </Text>
            ) : null}
            <Text className="text-sm text-ink">
              {t('disputes.decision.why')}: {state.decision.reason}
            </Text>
            {dispute.status === 'decided' && state.reviewUntil ? (
              <Text className="text-sm text-ink">
                {t('disputes.decision.appliedOn', { date: moment(state.reviewUntil) })}
              </Text>
            ) : null}
            {dispute.status === 'review' ? (
              <Text className="text-sm text-ink">{t('disputes.decision.inReview')}</Text>
            ) : null}
            {dispute.status === 'resolved' ? (
              <Text className="text-sm text-ink">{t('disputes.decision.done')}</Text>
            ) : null}
          </View>
        ) : (
          <Text className="text-sm">{t('disputes.resolved')}</Text>
        )}
        {state.canRequestReview ? (
          <>
            <Text className="text-sm">{t('disputes.reviewHint')}</Text>
            {problem}
            <Actions
              primary={
                <Button
                  variant="secondary"
                  label={t('disputes.askReview')}
                  loading={busy}
                  onPress={async () => {
                    setBusy(true);
                    await done(await askReview(id));
                  }}
                />
              }
            />
          </>
        ) : null}
      </View>
    );
  }

  if (!state.canOpen) return null;
  if (!asking) {
    return (
      <Button
        ref={back}
        variant="ghost"
        label={t('disputes.open')}
        onPress={() => setAsking(true)}
      />
    );
  }

  return (
    <Question
      ref={question}
      className="rounded-card bg-surface p-4 shadow-card"
      says={
        <>
          <Text variant="title" accessibilityRole="header">
            {t('disputes.openTitle')}
          </Text>
          <Text className="text-sm">{t('disputes.intro')}</Text>
        </>
      }
    >
      <View accessibilityRole="radiogroup" className="gap-2">
        {REASONS.map((one) => (
          <PressableScale
            key={one}
            accessibilityRole="radio"
            accessibilityState={{ checked: one === reason }}
            aria-checked={one === reason}
            onPress={() => setReason(one)}
            className={`min-h-12 justify-center rounded-field border px-4 py-2 ${
              one === reason ? 'border-forest bg-forest-soft' : 'border-line bg-surface'
            }`}
          >
            <Text className="text-ink">{t(`disputes.reason.${one}`)}</Text>
          </PressableScale>
        ))}
      </View>
      {field(t('disputes.description'))}
      {problem}
      <Actions
        primary={<Button label={t('disputes.send')} loading={busy} onPress={open} />}
        secondary={
          <Button
            variant="ghost"
            label={t('disputes.cancel')}
            onPress={() => {
              setAsking(false);
              setFailure(null);
            }}
          />
        }
      />
    </Question>
  );
}
