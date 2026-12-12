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
import { EvidenceGallery } from '../disputes/evidence';
import { euros } from '../sitter/money';
import { AdminTabs } from './admin-tabs';
import { type DisputeFile, decide, type QueuedDispute, useFile, useQueue } from './api';

/**
 * The disputes on a desktop: the queue on the left, the oldest first, and the one chosen on the right
 * with everything needed to decide it. Each dispute keeps its own address.
 */
export function Workspace({ selectedId }: { selectedId: string | null }) {
  const { t } = useTranslation();
  const { state, reload } = useQueue();
  const queue = state && 'data' in state ? state.data : null;

  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 flex-row self-center">
        <ScrollView
          className="w-[400px]"
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerClassName="gap-4 px-8 py-6"
        >
          <AdminTabs current="disputes" />
          <Text variant="headline" accessibilityRole="header">
            {t('admin.disputes')}
          </Text>
          {state && 'failure' in state ? (
            <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
          ) : null}
          {state ? null : <Loading />}
          {queue?.length === 0 ? (
            <EmptyState title={t('admin.noDisputesTitle')} text={t('admin.noDisputes')} />
          ) : null}
          {queue?.map((one, index) => (
            <Rise key={one.bookingId} order={index % 5}>
              <QueueCard one={one} active={one.bookingId === selectedId} />
            </Rise>
          ))}
        </ScrollView>
        <ScrollView className="flex-1" contentContainerClassName="max-w-2xl gap-4 py-6 pr-8 pl-2">
          {selectedId ? (
            <Selected key={selectedId} id={selectedId} onDecided={reload} />
          ) : (
            <View className="items-center gap-4 rounded-card bg-mist p-12">
              <Float>
                <Pet kind="dog" size={120} />
              </Float>
              <Text className="text-center text-base">{t('admin.pick')}</Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

function QueueCard({ one, active }: { one: QueuedDispute; active: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const late = new Date(one.respondBy) < new Date();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${one.ownerName} · ${one.sitterName}`}
      onPress={() =>
        router.navigate({ pathname: '/admin/disputes/[id]', params: { id: one.bookingId } })
      }
      className={`gap-1 rounded-card p-4 shadow-card ${active ? 'border-2 border-forest bg-surface' : 'bg-surface'}`}
    >
      <Text className="font-semibold text-ink">
        {one.ownerName} · {one.sitterName}
      </Text>
      <Text className="text-sm">{t(`disputes.reason.${one.reason}`)}</Text>
      <Text className="text-sm">
        {euros(one.amountCents)} · {moment(one.openedAt)}
      </Text>
      <Text className="text-sm text-forest">
        {one.review
          ? t('admin.review')
          : late
            ? t('admin.answered')
            : t('admin.waitingUntil', { date: moment(one.respondBy) })}
      </Text>
    </PressableScale>
  );
}

function Selected({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const { state, reload } = useFile(id);
  if (state && 'data' in state) {
    return (
      <File
        id={id}
        file={state.data}
        onDecided={async () => {
          await reload();
          onDecided();
        }}
      />
    );
  }
  if (state) return <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />;
  return <Loading />;
}

const who = (file: DisputeFile, role: 'owner' | 'sitter') =>
  role === 'owner' ? file.booking.ownerName : file.booking.sitterName;

function File({
  id,
  file,
  onDecided,
}: {
  id: string;
  file: DisputeFile;
  onDecided: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const { dispute, booking, payment } = file;
  const other = dispute.openedBy === 'owner' ? 'sitter' : 'owner';
  const first = file.decisions.find((one) => one.round === 1);
  const waiting = dispute.status === 'open' || dispute.status === 'review';

  return (
    <>
      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t(`disputes.reason.${dispute.reason}`)}
        </Text>
        <Text className="text-sm">
          {t(`search.service.${booking.service}`)} · {period(booking.from, booking.to)} ·{' '}
          {euros(booking.totalCents)}
        </Text>
        <Text className="text-sm">
          {payment
            ? t('admin.payment', {
                status: t(`admin.paymentStatus.${payment.status}`, payment.status),
                amount: euros(payment.amountCents),
              })
            : t('admin.noPayment')}
        </Text>
      </View>

      <Version
        title={t('admin.versionOf', { name: who(file, dispute.openedBy) })}
        text={dispute.description}
      />
      <Version
        title={t('admin.versionOf', { name: who(file, other) })}
        text={dispute.response ?? t('admin.noVersion')}
        muted={!dispute.response}
      />

      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.photos')}
        </Text>
        {file.photos.length === 0 ? (
          <Text className="text-sm">{t('admin.noPhotos')}</Text>
        ) : (
          <EvidenceGallery
            pictures={file.photos.map((one) => ({
              id: one.id,
              url: one.url,
              caption: t('admin.photoFrom', { name: who(file, one.from) }),
            }))}
          />
        )}
      </View>

      {file.reports.length > 0 ? (
        <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
          <Text variant="title" accessibilityRole="header">
            {t('admin.reports')}
          </Text>
          {file.reports.map((one) => (
            <Text key={`${one.from}-${one.reason}`} className="text-ink">
              {who(file, one.from)}: {t(`reports.reason.${one.reason}`, one.reason)}
              {one.details ? ` — ${one.details}` : ''}
            </Text>
          ))}
        </View>
      ) : null}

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
        <View key={one.round} className="gap-2 rounded-card bg-forest-soft p-4">
          <Text variant="title" accessibilityRole="header">
            {t(one.round === 1 ? 'admin.decisionRound1' : 'admin.decisionRound2')}
          </Text>
          <Text className="font-semibold text-ink">
            {t(`admin.outcome.${one.outcome}`)} · {euros(one.refundCents)} /{' '}
            {euros(one.amountCents)}
          </Text>
          <Text className="text-ink">{one.reason}</Text>
          <Text className="text-sm">{moment(one.decidedAt)}</Text>
        </View>
      ))}
      {dispute.status === 'decided' ? (
        <Text className="rounded-control bg-mist p-3 text-sm">{t('admin.appliesWhenOver')}</Text>
      ) : null}
      {dispute.status === 'review' && first?.byMe ? (
        <Text accessibilityRole="alert" className="rounded-control bg-coral-soft p-3 text-ink">
          {t('admin.yourFirst')}
        </Text>
      ) : null}
      {waiting && payment && !(dispute.status === 'review' && first?.byMe) ? (
        <>
          {dispute.status === 'review' ? (
            <Text className="rounded-control bg-mist p-3 text-sm">{t('admin.isReview')}</Text>
          ) : null}
          <Decide id={id} amountCents={payment.amountCents} onDecided={onDecided} />
        </>
      ) : null}
    </>
  );
}

function Version({ title, text, muted }: { title: string; text: string; muted?: boolean }) {
  return (
    <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      <Text className={muted ? 'text-sm' : 'text-ink'}>{text}</Text>
    </View>
  );
}

const OUTCOMES = ['release', 'refund', 'split'] as const;

/** A decision about money is irreversible, so it takes a reason and a second, explicit confirmation. */
function Decide({
  id,
  amountCents,
  onDecided,
}: {
  id: string;
  amountCents: number;
  onDecided: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number] | null>(null);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refundCents = Math.round(Number.parseFloat(amount.replace(',', '.')) * 100);
  const splitOk = refundCents > 0 && refundCents < amountCents;
  const ready = outcome !== null && reason.trim().length >= 20 && (outcome !== 'split' || splitOk);

  const begin = () => {
    if (!outcome) return setFailure('decisionOutcome');
    if (outcome === 'split' && !splitOk) return setFailure('decisionAmount');
    if (!ready) return setFailure('decisionReason');
    setFailure(null);
    setConfirming(true);
  };

  const send = async () => {
    if (!outcome) return;
    setBusy(true);
    const failed = await decide(id, {
      outcome,
      reason: reason.trim(),
      ...(outcome === 'split' && { refundCents }),
    });
    setBusy(false);
    setFailure(failed);
    setConfirming(false);
    if (!failed || failed === 'decisionAlready') await onDecided();
  };

  return (
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title" accessibilityRole="header">
        {t('admin.decide')}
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
            <Text className="text-ink">{t(`admin.outcome.${one}`)}</Text>
          </PressableScale>
        ))}
      </View>
      {outcome === 'split' ? (
        <Field
          accessibilityLabel={t('admin.splitAmount', { total: euros(amountCents) })}
          placeholder={t('admin.splitAmount', { total: euros(amountCents) })}
          value={amount}
          onChangeText={(text) => {
            setAmount(text);
            setConfirming(false);
          }}
          keyboardType="decimal-pad"
        />
      ) : null}
      <Field
        box="short"
        accessibilityLabel={t('admin.reasonLabel')}
        placeholder={t('admin.reasonLabel')}
        value={reason}
        onChangeText={(text) => {
          setReason(text);
          setConfirming(false);
        }}
        multiline
        maxLength={2000}
      />
      <Text className="text-sm">{t('admin.reasonHint')}</Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      {confirming ? (
        <View className="gap-2 rounded-control bg-coral-soft p-3">
          <Text accessibilityRole="alert" className="text-ink">
            {t('admin.confirm', {
              outcome: t(`admin.outcome.${outcome}`),
              refund: euros(
                outcome === 'refund' ? amountCents : outcome === 'split' ? refundCents : 0,
              ),
            })}
          </Text>
          <Button label={t('admin.confirmYes')} loading={busy} onPress={send} />
          <Button
            variant="ghost"
            label={t('admin.confirmNo')}
            onPress={() => setConfirming(false)}
          />
        </View>
      ) : (
        <Button label={t('admin.decideNow')} onPress={begin} />
      )}
    </View>
  );
}
