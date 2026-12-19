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
import { moment } from '../disputes/api';
import { AdminTabs } from './admin-tabs';
import {
  type AppealFile,
  decideAboutAppeal,
  type QueuedAppeal,
  useAppealFile,
  useAppealQueue,
} from './api';
import { FilePane } from './file-pane';

/**
 * The appeals of suspended people: the queue on the left and, on the right, what they say with the
 * reason they were suspended. Another administrator than the one who suspended decides (spec 011).
 */
export function AppealsWorkspace({ selectedId }: { selectedId: string | null }) {
  const { t } = useTranslation();
  const { state, reload } = useAppealQueue();
  const queue = state && 'data' in state ? state.data : null;

  return (
    <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
      <View className="w-full max-w-page flex-1 flex-row self-center">
        <ScrollView
          className="w-[400px]"
          style={{ flexGrow: 0, flexShrink: 0 }}
          contentContainerClassName="gap-4 px-8 py-6"
        >
          <AdminTabs current="appeals" />
          <Text variant="headline" accessibilityRole="header">
            {t('admin.appeals.title')}
          </Text>
          {state && 'failure' in state ? (
            <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />
          ) : null}
          {state ? null : <Loading />}
          {queue?.length === 0 ? (
            <EmptyState title={t('admin.appeals.noneTitle')} text={t('admin.appeals.none')} />
          ) : null}
          {queue?.map((one, index) => (
            <Rise key={one.id} order={index % 5}>
              <QueueCard one={one} active={one.id === selectedId} />
            </Rise>
          ))}
        </ScrollView>
        <FilePane>
          {selectedId ? (
            <Selected key={selectedId} id={selectedId} onDecided={reload} />
          ) : (
            <View className="items-center gap-4 rounded-card bg-mist p-12">
              <Float>
                <Pet kind="dog" size={120} />
              </Float>
              <Text className="text-center text-base">{t('admin.appeals.pick')}</Text>
            </View>
          )}
        </FilePane>
      </View>
    </View>
  );
}

function QueueCard({ one, active }: { one: QueuedAppeal; active: boolean }) {
  const router = useRouter();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={one.subjectName}
      onPress={() => router.navigate({ pathname: '/admin/appeals/[id]', params: { id: one.id } })}
      className={`gap-1 rounded-card p-4 shadow-card ${active ? 'border-2 border-forest bg-surface' : 'bg-surface'}`}
    >
      <Text className="font-semibold text-ink">
        {one.subjectName} · {one.subjectCity}
      </Text>
      <Text className="text-sm">{moment(one.createdAt)}</Text>
    </PressableScale>
  );
}

function Selected({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const { state, reload } = useAppealFile(id);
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

const OUTCOMES = ['lifted', 'upheld'] as const;

function File({ id, file, onDecided }: { id: string; file: AppealFile; onDecided: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [outcome, setOutcome] = useState<(typeof OUTCOMES)[number] | null>(null);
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
    const failed = await decideAboutAppeal(id, outcome, reason.trim());
    setBusy(false);
    setFailure(failed);
    setConfirming(false);
    if (!failed || failed === 'decisionAlready') await onDecided();
  };

  return (
    <>
      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.appeals.statement')}
        </Text>
        <Text className="text-ink">{file.statement}</Text>
        <Text className="text-sm">{moment(file.createdAt)}</Text>
      </View>

      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title" accessibilityRole="header">
          {t('admin.appeals.reason')}
        </Text>
        <Text className="text-ink">{file.suspensionReason}</Text>
        <Text className="text-sm">
          {file.until
            ? `${t('admin.appeals.untilLabel')}: ${moment(file.until)}`
            : t('admin.appeals.indefinite')}
        </Text>
        <Button
          variant="ghost"
          label={t('admin.appeals.seeReport')}
          onPress={() =>
            router.navigate(
              file.reportedProfileId
                ? { pathname: '/admin/profiles/[id]', params: { id: file.reportedProfileId } }
                : { pathname: '/admin/reports/[id]', params: { id: file.reportId } },
            )
          }
        />
      </View>

      {file.decision ? (
        <View className="gap-2 rounded-card bg-forest-soft p-4">
          <Text variant="title" accessibilityRole="header">
            {t('admin.appeals.decided')}
          </Text>
          <Text className="font-semibold text-ink">
            {t(`admin.appeals.outcome.${file.decision.outcome}`)}
          </Text>
          <Text className="text-ink">{file.decision.reason}</Text>
          <Text className="text-sm">{moment(file.decision.decidedAt)}</Text>
        </View>
      ) : file.status === 'closed' ? (
        <Text className="rounded-control bg-mist p-3 text-ink">{t('admin.appeals.closed')}</Text>
      ) : file.mine ? (
        <Text accessibilityRole="alert" className="rounded-control bg-coral-soft p-3 text-ink">
          {t('admin.appeals.mine')}
        </Text>
      ) : (
        <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
          <Text variant="title" accessibilityRole="header">
            {t('admin.appeals.decision')}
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
                <Text className="text-ink">{t(`admin.appeals.${one}`)}</Text>
              </PressableScale>
            ))}
          </View>
          <Field
            box="short"
            accessibilityLabel={t('admin.appeals.reasonLabel')}
            placeholder={t('admin.appeals.reasonLabel')}
            value={reason}
            onChangeText={(text) => {
              setReason(text);
              setConfirming(false);
            }}
            multiline
            maxLength={2000}
          />
          <Text className="text-sm">{t('admin.appeals.reasonHint')}</Text>
          {failure ? (
            <Text accessibilityRole="alert" className="text-sm text-danger">
              {t(`errors.${failure}`)}
            </Text>
          ) : null}
          {confirming ? (
            <View className="gap-2 rounded-control bg-coral-soft p-3">
              <Text accessibilityRole="alert" className="text-ink">
                {t('admin.appeals.confirm', { outcome: t(`admin.appeals.outcome.${outcome}`) })}
              </Text>
              <Button label={t('admin.appeals.confirmYes')} loading={busy} onPress={send} />
              <Button
                variant="ghost"
                label={t('admin.appeals.confirmNo')}
                onPress={() => setConfirming(false)}
              />
            </View>
          ) : (
            <Button label={t('admin.appeals.now')} onPress={begin} />
          )}
        </View>
      )}
    </>
  );
}
