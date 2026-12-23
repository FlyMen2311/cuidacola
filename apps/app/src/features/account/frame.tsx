import { usePathname } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Avatar } from '../../components/ui/avatar';
import { Text } from '../../components/ui/text';
import { photoUrl } from '../media/photo';
import { useSignedInMe } from '../profile/me-context';
import { GalleryNotice, MeasureNotice } from '../profile/measure-notice';
import { AccountMenu } from './menu';
import { sectionOf } from './section';

/**
 * The left of the account on a desktop (spec 023, D2): who I am and the same lines as the list of a phone,
 * with the part being shown marked.
 */
export function AccountSide() {
  const { t } = useTranslation();
  const signed = useSignedInMe();
  const path = usePathname();
  const [failure, setFailure] = useState<string | null>(null);
  const profile = signed?.me.profile;
  if (!signed || !profile) return null;
  const { me, reload } = signed;

  return (
    <View role="navigation" aria-label={t('account.menu')} className="gap-4">
      <View className="flex-row items-center gap-4 rounded-card bg-surface p-5 shadow-card">
        <Avatar uri={me.photo && photoUrl(me.photo)} name={profile.firstName} />
        <View className="flex-1">
          <Text variant="title">{`${profile.firstName} ${profile.lastName}`}</Text>
          <Text className="text-sm">{`${profile.postalCode} ${profile.city}`}</Text>
          {/* One line, cut with an ellipsis; the whole address is still there for a screen reader. */}
          <Text className="text-sm" numberOfLines={1} accessibilityLabel={me.account.email}>
            {me.account.email}
          </Text>
        </View>
      </View>
      {failure ? (
        <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
          <Text className="text-ink">{t(`errors.${failure}`)}</Text>
        </View>
      ) : null}
      <AccountMenu
        hasPhoto={Boolean(me.photo)}
        measure={me.measure}
        profile={profile}
        reload={reload}
        current={sectionOf(path)}
        onFailure={setFailure}
      />
    </View>
  );
}

/** What the account asks of a sitter, over the part being shown so that the menu does not move (D8). */
export function AccountNotices() {
  const signed = useSignedInMe();
  const measure = signed?.me.measure;
  if (!signed || !measure) return null;
  return (
    <>
      <MeasureNotice measure={measure} />
      <GalleryNotice measure={measure} onClosed={signed.reload} />
    </>
  );
}
