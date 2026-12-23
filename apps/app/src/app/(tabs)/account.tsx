import { Redirect, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Rise } from '../../components/motion';
import { Page } from '../../components/page';
import { Avatar } from '../../components/ui/avatar';
import { Text } from '../../components/ui/text';
import { AccountMenu } from '../../features/account/menu';
import { photoUrl } from '../../features/media/photo';
import type { Me } from '../../features/profile/api';
import { GalleryNotice, MeasureNotice } from '../../features/profile/measure-notice';
import { SignedIn } from '../../features/profile/signed-in';
import { noindex } from '../../features/seo/site';
import { useDesktop } from '../../hooks/use-desktop';

export const generateMetadata = () => noindex('Mi cuenta');

export default function Account() {
  const { t } = useTranslation();
  const { intent, next } = useLocalSearchParams<{ intent?: string; next?: string }>();
  const desktop = useDesktop();

  return (
    <SignedIn back={null} title={t('account.title')}>
      {(me, reload) =>
        // On a desktop the account opens its first part beside its menu (spec 023, D5), at its own
        // address so that no part is shown under two; phones keep the list.
        me.profile && desktop ? (
          <Redirect href="/profile" />
        ) : me.profile ? (
          <MyAccount
            photo={me.photo}
            email={me.account.email}
            profile={me.profile}
            measure={me.measure}
            reload={reload}
          />
        ) : (
          // A new account completes its profile first.
          <Redirect
            href={{
              pathname: '/profile',
              params: { ...(intent === 'sitter' && { intent }), ...(next && { next }) },
            }}
          />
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
  const [failure, setFailure] = useState<string | null>(null);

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
              {/* One line, cut with an ellipsis; whole for a screen reader (spec 025, D4). */}
              <Text className="text-sm" numberOfLines={1} accessibilityLabel={email}>
                {email}
              </Text>
            </View>
          </View>
        </Rise>
        <View className="lg:flex-1">
          <AccountMenu
            hasPhoto={Boolean(photo)}
            measure={measure}
            profile={profile}
            reload={reload}
            onFailure={setFailure}
          />
        </View>
      </View>
    </Page>
  );
}
