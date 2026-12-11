import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextInput, View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { REASONS, type Reason, sendReport } from './api';

/** A quiet way to tell us something went wrong with the other person. */
export function ReportSection({ id }: { id: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason | null>(null);
  const [details, setDetails] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (sent) return <Text className="text-sm">{t('reports.thanks')}</Text>;
  if (!open) {
    return <Button variant="ghost" label={t('reports.open')} onPress={() => setOpen(true)} />;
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
    <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
      <Text variant="title">{t('reports.title')}</Text>
      <View accessibilityRole="radiogroup" className="gap-2">
        {REASONS.map((one) => (
          <PressableScale
            key={one}
            accessibilityRole="radio"
            accessibilityState={{ checked: one === reason }}
            aria-checked={one === reason}
            onPress={() => setReason(one)}
            className={`min-h-11 justify-center rounded-2xl border px-4 py-2 ${
              one === reason ? 'border-forest bg-forest-soft' : 'border-line bg-surface'
            }`}
          >
            <Text className="text-ink">{t(`reports.reason.${one}`)}</Text>
          </PressableScale>
        ))}
      </View>
      <TextInput
        accessibilityLabel={t('reports.details')}
        placeholder={t('reports.details')}
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={1000}
        textAlignVertical="top"
        className="min-h-24 rounded-2xl border border-line bg-surface px-4 py-3 font-body text-base text-ink"
      />
      {failure ? (
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      <Button label={t('reports.send')} loading={busy} onPress={submit} />
      <Text className="text-sm">{t('reports.private')}</Text>
    </View>
  );
}
