import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Field } from '../../components/ui/field';
import { useAsked } from '../../components/ui/question';
import { Text } from '../../components/ui/text';
import { lift } from './api';

/** Lifting a suspension takes a written reason, as every other decision of the panel (spec 028). */
export function LiftSuspension({
  suspensionId,
  onLifted,
}: {
  suspensionId: string;
  onLifted: () => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  // It asks for words: the field takes the focus on its own, and this gives it back.
  const { back } = useAsked(asking);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const send = async () => {
    if (reason.trim().length < 20) return setFailure('decisionReason');
    setBusy(true);
    const failed = await lift(suspensionId, reason.trim());
    setFailure(failed);
    if (!failed) await onLifted();
    setBusy(false);
  };

  if (!asking) {
    return (
      <Actions
        primary={
          <Button
            ref={back}
            variant="soft"
            label={t('admin.reports.lift')}
            onPress={() => setAsking(true)}
          />
        }
      />
    );
  }
  return (
    <View className="gap-3">
      <Text variant="label">{t('admin.reports.liftReason')}</Text>
      <Field
        box="short"
        accessibilityLabel={t('admin.reports.liftReason')}
        value={reason}
        onChangeText={(text) => {
          setReason(text);
          setFailure(null);
        }}
        multiline
        maxLength={2000}
        autoFocus
      />
      <Text className="text-sm">{t('admin.reports.liftHint')}</Text>
      {failure ? (
        <Text accessibilityRole="alert" className="text-danger text-sm">
          {t(`errors.${failure}`)}
        </Text>
      ) : null}
      <Actions
        primary={<Button label={t('admin.reports.lift')} loading={busy} onPress={send} />}
        secondary={
          <Button
            variant="ghost"
            label={t('admin.reports.liftCancel')}
            onPress={() => {
              setAsking(false);
              setReason('');
              setFailure(null);
            }}
          />
        }
      />
    </View>
  );
}
