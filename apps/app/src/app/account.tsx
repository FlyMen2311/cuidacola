import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { Switch } from '../components/ui/switch';
import { Text } from '../components/ui/text';
import { authClient } from '../features/auth/client';
import { type Me, updateSitter } from '../features/profile/api';
import { SignedIn } from '../features/profile/signed-in';
import { SitterCard } from '../features/profile/sitter-card';

export default function Account() {
  const { intent } = useLocalSearchParams<{ intent?: string }>();

  return (
    <SignedIn>
      {(me, reload) =>
        me.profile && me.preview ? (
          <MyProfile
            email={me.account.email}
            profile={me.profile}
            preview={me.preview}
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
  email: string;
  profile: NonNullable<Me['profile']>;
  preview: NonNullable<Me['preview']>;
  reload: () => void;
};

function MyProfile({ email, profile, preview, reload }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const toggle = async (enabled: boolean) => {
    setBusy(true);
    const result = await updateSitter(enabled);
    setFailure('failure' in result ? result.failure : null);
    await reload();
    setBusy(false);
  };

  return (
    <Screen title={t('account.title')} error={failure && t(`errors.${failure}`)}>
      <SitterCard
        title={t(profile.sitterEnabled ? 'sitter.activeTitle' : 'sitter.title')}
        body={t(profile.sitterEnabled ? 'sitter.activeBody' : 'sitter.body')}
      >
        {profile.sitterEnabled ? (
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 font-semibold text-ink">{t('account.sitter')}</Text>
            <Switch label={t('account.sitter')} value disabled={busy} onChange={toggle} />
          </View>
        ) : (
          <Button label={t('sitter.join')} loading={busy} onPress={() => toggle(true)} />
        )}
      </SitterCard>

      <View className="gap-3 rounded-card bg-surface p-4 shadow-sm">
        <View className="flex-row items-center gap-4">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-sun">
            <Text variant="title">{profile.firstName.charAt(0).toUpperCase()}</Text>
          </View>
          <View className="flex-1">
            <Text variant="title">{`${profile.firstName} ${profile.lastName}`}</Text>
            <Text className="text-sm">{`${profile.postalCode} ${profile.city}`}</Text>
            <Text className="text-sm">{email}</Text>
          </View>
        </View>
        <Button variant="ghost" label={t('account.edit')} onPress={() => router.push('/profile')} />
      </View>

      <View className="gap-1 rounded-card bg-surface p-4 shadow-sm">
        <Text className="text-sm">{t('account.preview')}</Text>
        <Text variant="title">{`${preview.firstName} ${preview.lastInitial}. · ${preview.city}`}</Text>
        <Text className="text-sm">{t('account.privacy')}</Text>
      </View>

      <Button variant="ghost" label={t('account.data')} onPress={() => router.push('/data')} />
      <Button
        variant="ghost"
        label={t('account.signOut')}
        loading={leaving}
        onPress={async () => {
          setLeaving(true);
          await authClient.signOut();
          router.replace('/');
        }}
      />
    </Screen>
  );
}
