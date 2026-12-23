import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale, Rise } from '../../components/motion';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { useAsked } from '../../components/ui/question';
import { Text } from '../../components/ui/text';
import { shortPeriod } from '../bookings/calendar';
import { moment } from '../disputes/api';
import { euros } from '../sitter/money';
import { AdminFrame } from './admin-frame';
import {
  decideAboutReport,
  type QueuedReport,
  type ReportFile,
  useReportFile,
  useReportQueue,
} from './api';
import { ConfirmDecision } from './confirm-decision';
import { type Duration, DurationPicker, MONTH, untilOf } from './duration';
import { LiftSuspension } from './lift-suspension';

/**
 * The reports on a desktop, like the disputes: the queue on the left, with whoever several people
 * have reported first, and the one chosen on the right with what is needed to decide it (spec 011).
 */
export function ReportsWorkspace({ selectedId }: { selectedId: string | null }) {
  const { t } = useTranslation();
  const { state, reload } = useReportQueue();
  const queue = state && 'data' in state ? state.data : null;

  return (
    <AdminFrame
      tab="reports"
      title={t('admin.reports.title')}
      pick={t('admin.reports.pick')}
      pet="cat"
      file={
        selectedId ? <Selected key={selectedId} id={selectedId} onDecided={reload} /> : undefined
      }
      list={
        <>
          {state && 'failure' in state ? (
            <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
          ) : null}
          {state ? null : <Loading />}
          {queue?.length === 0 ? (
            <EmptyState title={t('admin.reports.noneTitle')} text={t('admin.reports.none')} />
          ) : null}
          {queue?.map((one, index) => (
            <Rise key={one.id} order={index % 5}>
              <QueueCard one={one} active={one.id === selectedId} />
            </Rise>
          ))}
        </>
      }
    />
  );
}

function QueueCard({ one, active }: { one: QueuedReport; active: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() => router.navigate({ pathname: '/admin/reports/[id]', params: { id: one.id } })}
      className={`gap-1 rounded-card p-4 shadow-card ${active ? 'border-2 border-forest bg-surface' : 'bg-surface'}`}
    >
      <Text className="font-semibold text-ink">
        {one.subjectName} · {one.subjectCity}
      </Text>
      <Text className="text-sm">{t(`reports.reason.${one.reason}`)}</Text>
      <Text className="text-sm">
        {t(`admin.reports.fromRole.${one.from}`)} · {shortPeriod(one.bookingFrom, one.bookingFrom)}
      </Text>
      <Text className="text-sm">{moment(one.createdAt)}</Text>
      {one.priority ? (
        <Text className="text-sm font-semibold text-danger">
          {t('admin.reports.reportedBy', { count: one.reporters })}
        </Text>
      ) : null}
    </PressableScale>
  );
}

function Selected({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const { state, reload } = useReportFile(id);
  if (state && 'data' in state) {
    return (
      <File
        id={id}
        file={state.data}
        onChanged={async () => {
          await reload();
          onDecided();
        }}
      />
    );
  }
  if (state) return <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />;
  return <Loading />;
}

const who = (file: ReportFile, role: 'owner' | 'sitter') =>
  role === 'owner' ? file.booking.ownerName : file.booking.sitterName;

function File({ id, file, onChanged }: { id: string; file: ReportFile; onChanged: () => void }) {
  const { t } = useTranslation();
  const { report, booking } = file;

  return (
    <>
      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.reports.about', {
            from: who(file, report.from),
            about: who(file, report.about),
          })}
        </Text>
        <Text className="font-semibold text-ink">{t(`reports.reason.${report.reason}`)}</Text>
        <Text className="text-sm">{t('admin.reports.whatHappened')}</Text>
        <Text className={report.details ? 'text-ink' : 'text-sm'}>
          {report.details ?? t('admin.reports.noDetails')}
        </Text>
        <Text className="text-sm">{moment(report.createdAt)}</Text>
        {file.reporters > 1 ? (
          <Text className="font-semibold text-danger">
            {t('admin.reports.reportedBy', { count: file.reporters })}
          </Text>
        ) : null}
      </View>

      <View className="gap-1 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.reports.booking')}
        </Text>
        <Text className="text-ink">
          {booking.ownerName} · {booking.sitterName}
        </Text>
        <Text className="text-sm">
          {t(`offer.price.${booking.service}`, booking.service)} ·{' '}
          {shortPeriod(booking.from, booking.to)} · {euros(booking.totalCents)}
        </Text>
      </View>

      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.chat')}
        </Text>
        {file.chat.length === 0 ? <Text className="text-sm">{t('admin.noChat')}</Text> : null}
        {file.chat.map((one) => (
          <View key={`${one.sentAt}-${one.body}`} className="gap-0.5">
            <Text className="text-xs">
              {who(file, one.from)} · {moment(one.sentAt)}
            </Text>
            <Text className="text-ink">{one.body}</Text>
          </View>
        ))}
      </View>

      {file.decisions.map((one) => (
        <View key={one.decidedAt} className="gap-2 rounded-card bg-forest-soft p-4">
          <Text variant="title" accessibilityRole="header">
            {t('admin.reports.decided')}
          </Text>
          <Text className="font-semibold text-ink">
            {t(`admin.reports.outcome.${one.outcome}`)}
          </Text>
          <Text className="text-ink">{one.reason}</Text>
          <Text className="text-sm">{moment(one.decidedAt)}</Text>
        </View>
      ))}

      {file.suspension ? (
        <View className="gap-2 rounded-card bg-coral-soft p-4">
          <Text accessibilityRole="alert" className="text-ink">
            {file.suspension.until
              ? t('admin.reports.suspendedUntil', { date: moment(file.suspension.until) })
              : t('admin.reports.suspended')}
          </Text>
          <LiftSuspension
            key={file.suspension.id}
            suspensionId={file.suspension.id}
            onLifted={onChanged}
          />
        </View>
      ) : null}

      {report.status === 'open' ? <Decide id={id} onDecided={onChanged} /> : null}
    </>
  );
}

const OUTCOMES = ['no_action', 'warning', 'suspension'] as const;
/** A sanction is hard to take back, so it takes a reason the person will read and a second step. */
function Decide({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number] | null>(null);
  const [duration, setDuration] = useState<Duration>(MONTH);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const { question, back } = useAsked(confirming);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const begin = () => {
    if (!outcome) return setFailure('decisionOutcome');
    if (reason.trim().length < 20) return setFailure('decisionReason');
    setFailure(null);
    setConfirming(true);
  };

  const send = async () => {
    if (!outcome) return;
    setBusy(true);
    const until = outcome === 'suspension' ? untilOf(duration) : null;
    const failed = await decideAboutReport(id, { outcome, reason: reason.trim(), until });
    setFailure(failed);
    // The question stays until the decision is seen: the button that opened it does not come back for a moment.
    if (!failed || failed === 'decisionAlready') await onDecided();
    setBusy(false);
    setConfirming(false);
  };

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {t('admin.reports.decision')}
      </Text>
      <View accessibilityRole="radiogroup" className="gap-2">
        {OUTCOMES.map((one) => (
          <PressableScale
            key={one}
            accessibilityRole="radio"
            accessibilityState={{ checked: one === outcome }}
            aria-checked={one === outcome}
            onPress={() => {
              setOutcome(one);
              setConfirming(false);
            }}
            className={`min-h-12 justify-center rounded-field border px-4 py-2 ${
              one === outcome ? 'border-forest bg-forest-soft' : 'border-line bg-surface'
            }`}
          >
            <Text className="text-ink">{t(`admin.reports.outcome.${one}`)}</Text>
          </PressableScale>
        ))}
      </View>
      {outcome === 'suspension' ? (
        <View className="gap-2">
          <DurationPicker value={duration} onChange={setDuration} />
        </View>
      ) : null}
      <Field
        box="short"
        accessibilityLabel={t('admin.reports.reasonLabel')}
        placeholder={t('admin.reports.reasonLabel')}
        value={reason}
        onChangeText={(text) => {
          setReason(text);
          setConfirming(false);
        }}
        multiline
        maxLength={2000}
      />
      <Text className="text-sm">{t('admin.reports.reasonHint')}</Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      {confirming ? (
        <ConfirmDecision
          ref={question}
          says={t('admin.reports.confirm', { outcome: t(`admin.reports.outcome.${outcome}`) })}
          yes={t('admin.reports.confirmYes')}
          no={t('admin.reports.confirmNo')}
          busy={busy}
          onYes={send}
          onNo={() => setConfirming(false)}
        />
      ) : (
        <Actions primary={<Button ref={back} label={t('admin.reports.now')} onPress={begin} />} />
      )}
    </View>
  );
}
