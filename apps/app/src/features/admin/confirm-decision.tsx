import type { Ref } from 'react';
import { Platform, type ViewInstance } from 'react-native';

import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { Question } from '../../components/ui/question';
import { Text } from '../../components/ui/text';

type Props = {
  ref: Ref<ViewInstance>;
  /** What is about to be recorded, and that there is no way back. */
  says: string;
  yes: string;
  no: string;
  busy: boolean;
  onYes: () => void;
  onNo: () => void;
};

/** The last question before a decision of the team, which cannot be changed afterwards. */
export function ConfirmDecision({ ref, says, yes, no, busy, onYes, onNo }: Props) {
  return (
    <Question
      ref={ref}
      className="rounded-control bg-coral-soft p-3"
      says={
        // On the web the focus arrives here and reads it: as an alert too, it would be heard twice.
        <Text accessibilityRole={Platform.OS === 'web' ? undefined : 'alert'} className="text-ink">
          {says}
        </Text>
      }
    >
      <Actions
        primary={<Button label={yes} loading={busy} onPress={onYes} />}
        secondary={<Button variant="ghost" label={no} onPress={onNo} />}
      />
    </Question>
  );
}
