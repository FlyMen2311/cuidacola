import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Pet } from '../../components/illustrations/pet';
import { Float, PressableScale, Rise } from '../../components/motion';
import { MAIN_ID } from '../../components/skip-link';
import { EmptyState, ErrorState, Loading } from '../../components/states';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { Text } from '../../components/ui/text';
import { period } from '../bookings/calendar';
import { moment } from '../disputes/api';
import { euros } from '../sitter/money';
import { AdminTabs } from './admin-tabs';
import {
  decideAboutReport,
  lift,
  type QueuedReport,
  type ReportFile,
  useReportFile,
  useReportQueue,
} from './api';

/**
 * The reports on a desktop, like the disputes: the queue on the left, with whoever several people
 * have reported first, and the one chosen on the right with what is needed to decide it (spec 011).
 */
export function ReportsWorkspace({ selectedId }: { selectedId: string | null }) {
  const { t } = useTranslation();
  const { state, reload } = useReportQueue();
  const queue = state && 'data' in state ? state.data : null;

  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 flex-row self-center">
        <ScrollView
          className="w-[400px]"
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerClassName="gap-4 px-8 py-6"
        >
          <AdminTabs current="reports" />
          <Text variant="headline" accessibilityRole="header">
            {t('admin.reports.title')}
          </Text>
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
        </ScrollView>
        <ScrollView className="flex-1" contentContainerClassName="max-w-2xl gap-4 py-6 pr-8 pl-2">
          {selectedId ? (
            <Selected key={selectedId} id={selectedId} onDecided={reload} />
          ) : (
            <View className="items-center gap-4 rounded-card bg-mist p-12">
              <Float>
                <Pet kind="cat" size={120} />
              </Float>
              <Text className="text-center text-base">{t('admin.reports.pick')}</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function QueueCard({ one, active }: { one: QueuedReport; active: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${one.subjectName} · ${t(`reports.reason.${one.reason}`)}`}
      onPress={() => router.navigate({ pathname: '/admin/reports/[id]', params: { id: one.id } })}
      className={`gap-1 rounded-card p-4 shadow-card ${active ? 'border-2 border-forest bg-surface' : 'bg-surface'}`}
    >
      <Text className="font-semibold text-ink">
        {one.subjectName} · {one.subjectCity}
      </Text>
      <Text className="text-sm">{t(`reports.reason.${one.reason}`)}</Text>
      <Text className="text-sm">
        {t(`admin.reports.fromRole.${one.from}`)} · {period(one.bookingFrom, one.bookingFrom)}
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
  const [failure, setFailure] = useState<string | null>(null);

  const liftNow = async () => {
    if (!file.suspension) return;
    const failed = await lift(file.suspension.id);
    setFailure(failed);
    if (!failed) onChanged();
  };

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
          {period(booking.from, booking.to)} · {euros(booking.totalCents)}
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
            {t('admin.reports.suspended', {
              until: file.suspension.until ? ` · ${moment(file.suspension.until)}` : '',
            })}
          </Text>
          <Button variant="soft" label={t('admin.reports.lift')} onPress={liftNow} />
          {failure ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${failure}`)}
            </Text>
          ) : null}
        </View>
      ) : null}

      {report.status === 'open' ? <Decide id={id} onDecided={onChanged} /> : null}
    </>
  );
}

const OUTCOMES = ['no_action', 'warning', 'suspension'] as const;
const DURATIONS = [
  { key: 'days7', days: 7 },
  { key: 'days30', days: 30 },
  { key: 'days90', days: 90 },
  { key: 'open', days: null },
] as const;

/** A sanction is hard to take back, so it takes a reason the person will read and a second step. */
function Decide({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number] | null>(null);
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]>(DURATIONS[1]);
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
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
    const until =
      outcome === 'suspension' && duration.days
        ? new Date(Date.now() + duration.days * 24 * 60 * 60 * 1000).toISOString()
        : null;
    const failed = await decideAboutReport(id, { outcome, reason: reason.trim(), until });
    setBusy(false);
    setFailure(failed);
    setConfirming(false);
    if (!failed || failed === 'decisionAlready') await onDecided();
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
            className={`min-h-12 justify-center rounded-2xl border px-4 py-2 ${
              one === outcome ? 'border-forest bg-forest-soft' : 'border-line bg-surface'
            }`}
          >
            <Text className="text-ink">{t(`admin.reports.outcome.${one}`)}</Text>
          </PressableScale>
        ))}
      </View>
      {outcome === 'suspension' ? (
        <View className="gap-2">
          <Text variant="label">{t('admin.reports.duration')}</Text>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {DURATIONS.map((one) => (
              <PressableScale
                key={one.key}
                accessibilityRole="radio"
                accessibilityState={{ checked: one.key === duration.key }}
                aria-checked={one.key === duration.key}
                onPress={() => setDuration(one)}
                className={`min-h-10 justify-center rounded-full border px-4 ${
                  one.key === duration.key ? 'border-forest bg-forest' : 'border-line bg-surface'
                }`}
              >
                <Text className={one.key === duration.key ? 'text-surface' : 'text-ink'}>
                  {t(`admin.reports.${one.key}`)}
                </Text>
              </PressableScale>
            ))}
          </View>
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
        <View className="gap-2 rounded-control bg-coral-soft p-3">
          <Text accessibilityRole="alert" className="text-ink">
            {t('admin.reports.confirm', { outcome: t(`admin.reports.outcome.${outcome}`) })}
          </Text>
          <Button label={t('admin.reports.confirmYes')} loading={busy} onPress={send} />
          <Button
            variant="ghost"
            label={t('admin.reports.confirmNo')}
            onPress={() => setConfirming(false)}
          />
        </View>
      ) : (
        <Button label={t('admin.reports.now')} onPress={begin} />
      )}
    </View>
  );
}
