import { useRouter } from 'expo-router';
import Ban from 'lucide-react-native/icons/ban';
import FileText from 'lucide-react-native/icons/file-text';
import LogOut from 'lucide-react-native/icons/log-out';
import PawPrint from 'lucide-react-native/icons/paw-print';
import UserRoundPen from 'lucide-react-native/icons/user-round-pen';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Row, Rows } from '../../components/ui/row';
import { Text } from '../../components/ui/text';
import { authClient } from '../auth/client';
import { type Me, updateSitter } from '../profile/api';
import { forgetSearch } from '../search/kept';
import { BecomeSitter, SitterRows } from '../sitter/sitter-rows';
import type { Section } from './section';

type Props = {
  hasPhoto: boolean;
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
export function AccountMenu({ hasPhoto, profile, reload, current = null, onFailure }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [stuck, setStuck] = useState<'offline' | 'unknown' | null>(null);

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
  const leave = async () => {
    if (leaving) return;
    setLeaving(true);
    // Without a connection the session is still open: leaving as if it were not would be a lie.
    const failed = await authClient.signOut().then(
      ({ error }) => (error ? ('unknown' as const) : null),
      () => 'offline' as const,
    );
    setStuck(failed);
    setLeaving(false);
    if (failed) return;
    forgetSearch();
    router.replace('/');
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
        <SitterRows hasPhoto={hasPhoto} busy={busy} onStop={() => care(false)} current={current} />
      ) : (
        <BecomeSitter onJoin={() => care(true)} />
      )}
      {stuck ? (
        // Here and not at the top of the page, which is out of sight from the last line of the menu.
        <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
          <Text className="text-ink">{t(`errors.${stuck}`)}</Text>
        </View>
      ) : null}
      <Rows>
        <Row icon={FileText} label={t('account.data')} href="/data" current={current === 'data'} />
        <Row
          icon={Ban}
          label={t('account.blocked')}
          href="/blocked"
          current={current === 'blocked'}
        />
        <Row icon={LogOut} label={t('account.signOut')} onPress={leave} />
      </Rows>
    </View>
  );
}
