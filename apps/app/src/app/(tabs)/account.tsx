import { removePhoto } from '@cuidacola/api-client';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Rise } from '../../components/motion';
import { Page } from '../../components/page';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Switch } from '../../components/ui/switch';
import { Text } from '../../components/ui/text';
import { authClient } from '../../features/auth/client';
import { useBookings } from '../../features/bookings/api';
import { choosePhoto, deletePhoto, photoUrl } from '../../features/media/photo';
import { type Me, updateSitter } from '../../features/profile/api';
import { GalleryNotice, MeasureNotice } from '../../features/profile/measure-notice';
import { SignedIn } from '../../features/profile/signed-in';
import { SitterCard } from '../../features/profile/sitter-card';
import { noindex } from '../../features/seo/site';
import { SitterSection } from '../../features/sitter/sitter-section';

export const generateMetadata = () => noindex('Mi cuenta');

export default function Account() {
  const { t } = useTranslation();
  const { intent } = useLocalSearchParams<{ intent?: string }>();

  return (
    <SignedIn back={null} title={t('account.title')}>
      {(me, reload) =>
        me.profile && me.preview ? (
          <MyProfile
            photo={me.photo}
            email={me.account.email}
            profile={me.profile}
            preview={me.preview}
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
  preview: NonNullable<Me['preview']>;
  measure: Me['measure'];
  reload: () => void;
};

function MyProfile({ photo, email, profile, preview, measure, reload }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const [uploading, setUploading] = useState(false);

  const changePhoto = async (change: () => Promise<string | null>) => {
    setUploading(true);
    setFailure(await change());
    await reload();
    setUploading(false);
  };

  const toggle = async (enabled: boolean) => {
    setBusy(true);
    const result = await updateSitter(enabled);
    setFailure('failure' in result ? result.failure : null);
    await reload();
    setBusy(false);
  };

  return (
    <Page back={null} columns title={t('account.title')} error={failure && t(`errors.${failure}`)}>
      {measure ? <MeasureNotice measure={measure} /> : null}
      {measure ? <GalleryNotice measure={measure} onClosed={reload} /> : null}
      <BookingsButton />

      <Rise>
        <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
          <View className="flex-row items-center gap-4">
            <Avatar uri={photo && photoUrl(photo)} name={profile.firstName} />
            <View className="flex-1">
              <Text
                variant="title"
                numberOfLines={1}
              >{`${profile.firstName} ${profile.lastName}`}</Text>
              <Text className="text-sm">{`${profile.postalCode} ${profile.city}`}</Text>
            </View>
          </View>
          {/* On its own line, with the whole width of the card: a long address wraps instead of
              being cut, and rarely needs to (it is the one thing they check here). */}
          <Text className="break-all text-sm">{email}</Text>
          <View className="flex-row flex-wrap gap-2">
            <View className="min-w-36 flex-1">
              <Button
                variant="soft"
                label={t(photo ? 'account.changePhoto' : 'account.addPhoto')}
                loading={uploading}
                onPress={() => changePhoto(() => choosePhoto('/v1/me/photo'))}
              />
            </View>
            <View className="min-w-36 flex-1">
              <Button
                variant="soft"
                label={t('account.edit')}
                onPress={() => router.push('/profile')}
              />
            </View>
          </View>
          {photo ? (
            <Button
              variant="ghost"
              label={t('account.removePhoto')}
              onPress={() => changePhoto(() => deletePhoto(removePhoto))}
            />
          ) : null}
        </View>
      </Rise>

      <SitterCard
        showServices={!profile.sitterEnabled}
        title={t(profile.sitterEnabled ? 'sitter.activeTitle' : 'sitter.title')}
        body={t(profile.sitterEnabled ? 'sitter.activeBody' : 'sitter.body')}
      >
        {profile.sitterEnabled ? <SitterSection hasPhoto={Boolean(photo)} /> : null}
        {profile.sitterEnabled ? (
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 font-semibold text-ink">{t('account.sitter')}</Text>
            <Switch label={t('account.sitter')} value disabled={busy} onChange={toggle} />
          </View>
        ) : (
          <Button label={t('sitter.join')} loading={busy} onPress={() => toggle(true)} />
        )}
      </SitterCard>

      <View className="gap-2 rounded-card bg-surface p-4 shadow-card">
        <Text variant="title">{t('pets.title')}</Text>
        <Text className="text-sm">{t('pets.hint')}</Text>
        <Button variant="soft" label={t('pets.mine')} onPress={() => router.push('/pets')} />
      </View>

      <View className="gap-1 rounded-card bg-mist p-4">
        <Text className="text-sm">{t('account.preview')}</Text>
        <View className="flex-row items-center gap-3">
          <Avatar
            size="md"
            uri={preview.photo && photoUrl(preview.photo)}
            name={preview.firstName}
          />
          <Text
            variant="title"
            className="flex-1"
          >{`${preview.firstName} ${preview.lastInitial}. · ${preview.city}`}</Text>
        </View>
        <Text className="text-sm">{t('account.privacy')}</Text>
      </View>

      <View className="gap-2 lg:col-span-2 lg:flex-row lg:justify-start lg:gap-2">
        <Button variant="ghost" label={t('account.data')} onPress={() => router.push('/data')} />
        <Button
          variant="ghost"
          label={t('account.blocked')}
          onPress={() => router.push('/blocked')}
        />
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
      </View>
    </Page>
  );
}

/** Says what is waiting, so that no request or message goes unnoticed. */
function BookingsButton() {
  const { t } = useTranslation();
  const router = useRouter();
  const { state } = useBookings();
  const all = state && 'data' in state ? state.data.bookings : [];
  const waiting = all.filter((one) => one.choices.includes('accepted')).length;
  const unread = all.reduce((total, one) => total + one.unread, 0);

  // The tab bar already leads to the bookings; this only speaks up when something needs you.
  if (!waiting && !unread) return null;
  const label = waiting
    ? t('bookings.waiting', { count: waiting })
    : t('chat.unread', { count: unread });

  return (
    <View className="lg:col-span-2">
      <Button variant="accent" label={label} onPress={() => router.push('/bookings')} />
    </View>
  );
}
