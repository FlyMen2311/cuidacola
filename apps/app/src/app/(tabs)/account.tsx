import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Ban from 'lucide-react-native/icons/ban';
import FileText from 'lucide-react-native/icons/file-text';
import LogOut from 'lucide-react-native/icons/log-out';
import PawPrint from 'lucide-react-native/icons/paw-print';
import UserRoundPen from 'lucide-react-native/icons/user-round-pen';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Rise } from '../../components/motion';
import { Page } from '../../components/page';
import { Avatar } from '../../components/ui/avatar';
import { Row, Rows } from '../../components/ui/row';
import { Text } from '../../components/ui/text';
import { authClient } from '../../features/auth/client';
import { photoUrl } from '../../features/media/photo';
import { type Me, updateSitter } from '../../features/profile/api';
import { GalleryNotice, MeasureNotice } from '../../features/profile/measure-notice';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';
import { BecomeSitter, SitterRows } from '../../features/sitter/sitter-rows';

export const generateMetadata = () => noindex('Mi cuenta');

export default function Account() {
  const { t } = useTranslation();
  const { intent } = useLocalSearchParams<{ intent?: string }>();

  return (
    <SignedIn back={null} title={t('account.title')}>
      {(me, reload) =>
        me.profile ? (
          <MyAccount
            photo={me.photo}
            email={me.account.email}
            profile={me.profile}
            measure={me.measure}
            reload={reload}
          />
        ) : (
          // A new account completes its profile first.
          <Redirect href={intent === 'sitter' ? '/profile?intent=sitter' : '/profile'} />
        )
      }
    </SignedIn>
  );
}

type Props = {
  photo: string | null;
  email: string;
  profile: NonNullable<Me['profile']>;
  measure: Me['measure'];
  reload: () => void;
};

/** Who I am and a line for each thing I can change (spec 020, D9). */
function MyAccount({ photo, email, profile, measure, reload }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const care = async (enabled: boolean) => {
    if (busy) return;
    setBusy(true);
    const result = await updateSitter(enabled);
    const failed = 'failure' in result ? result.failure : null;
    setFailure(failed);
    await reload();
    setBusy(false);
    // The offer is what is left to do, as when someone signs up to care.
    if (enabled && !failed) router.push('/sitter');
  };
  const leave = async () => {
    if (leaving) return;
    setLeaving(true);
    await authClient.signOut();
    router.replace('/');
  };

  return (
    <Page back={null} columns title={t('account.title')} error={failure && t(`errors.${failure}`)}>
      {measure ? <MeasureNotice measure={measure} /> : null}
      {measure ? <GalleryNotice measure={measure} onClosed={reload} /> : null}

      {/* On a desktop who I am stays on the left and the lines go in one column on the right: nothing
          is left with a gap under it. */}
      <View className="gap-4 lg:col-span-2 lg:flex-row lg:items-start lg:gap-8">
        <Rise>
          <View className="flex-row items-center gap-4 py-2 lg:sticky lg:top-6 lg:w-64 lg:flex-col lg:items-start lg:rounded-card lg:bg-surface lg:p-5 lg:shadow-card">
            <Avatar uri={photo && photoUrl(photo)} name={profile.firstName} />
            <View className="flex-1 lg:flex-none">
              <Text variant="title">{`${profile.firstName} ${profile.lastName}`}</Text>
              <Text className="text-sm">{`${profile.postalCode} ${profile.city}`}</Text>
              {/* A long address wraps instead of being cut: it is the one thing they check here. */}
              <Text className="break-all text-sm">{email}</Text>
            </View>
          </View>
        </Rise>
        <View className="gap-4 lg:flex-1">
          <Rows>
            <Row icon={UserRoundPen} label={t('account.edit')} href="/profile" />
            <Row icon={PawPrint} label={t('pets.mine')} href="/pets" />
          </Rows>
          {profile.sitterEnabled ? (
            <SitterRows hasPhoto={Boolean(photo)} busy={busy} onStop={() => care(false)} />
          ) : (
            <BecomeSitter onJoin={() => care(true)} />
          )}
          <Rows>
            <Row icon={FileText} label={t('account.data')} href="/data" />
            <Row icon={Ban} label={t('account.blocked')} href="/blocked" />
            <Row icon={LogOut} label={t('account.signOut')} onPress={leave} />
          </Rows>
        </View>
      </View>
    </Page>
  );
}
