import { useRouter } from 'expo-router';
import Ban from 'lucide-react-native/icons/ban';
import FileText from 'lucide-react-native/icons/file-text';
import PawPrint from 'lucide-react-native/icons/paw-print';
import UserRoundPen from 'lucide-react-native/icons/user-round-pen';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Row, Rows } from '../../components/ui/row';
import { type Me, updateSitter } from '../profile/api';
import { BecomeSitter, SitterRows } from '../sitter/sitter-rows';
import type { Section } from './section';
import { SignOutRows } from './sign-out';

type Props = {
  hasPhoto: boolean;
  /** What the team asks them to change, if anything. */
  measure: Me['measure'];
  profile: NonNullable<Me['profile']>;
  reload: () => void;
  /** The line of what is shown beside the menu, on a desktop. */
  current?: Section | null;
  /** Why starting or stopping caring failed, or null when it worked. */
  onFailure: (failure: string | null) => void;
};

/**
 * The lines of the account: the list of the account on a phone and the menu beside each part of it on a
 * desktop, one piece so that both always offer the same (spec 023, D3).
 */
export function AccountMenu({
  hasPhoto,
  measure,
  profile,
  reload,
  current = null,
  onFailure,
}: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const care = async (enabled: boolean) => {
    if (busy) return;
    setBusy(true);
    const result = await updateSitter(enabled);
    const failed = 'failure' in result ? result.failure : null;
    onFailure(failed);
    await reload();
    setBusy(false);
    // The offer is what is left to do, as when someone signs up to care.
    if (enabled && !failed) router.push('/sitter');
  };

  return (
    <View className="gap-4">
      <Rows>
        <Row
          icon={UserRoundPen}
          label={t('account.edit')}
          href="/profile"
          current={current === 'profile'}
        />
        <Row icon={PawPrint} label={t('pets.mine')} href="/pets" current={current === 'pets'} />
      </Rows>
      {profile.sitterEnabled ? (
        <SitterRows
          hidden={Boolean(measure?.hidden.length)}
          hasPhoto={hasPhoto}
          busy={busy}
          onStop={() => care(false)}
          current={current}
        />
      ) : (
        <BecomeSitter onJoin={() => care(true)} />
      )}
      <SignOutRows>
        <Row icon={FileText} label={t('account.data')} href="/data" current={current === 'data'} />
        <Row
          icon={Ban}
          label={t('account.blocked')}
          href="/blocked"
          current={current === 'blocked'}
        />
      </SignOutRows>
    </View>
  );
}
