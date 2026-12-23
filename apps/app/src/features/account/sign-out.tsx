import { useRouter } from 'expo-router';
import LogOut from 'lucide-react-native/icons/log-out';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Row, Rows } from '../../components/ui/row';
import { Text } from '../../components/ui/text';
import { authClient } from '../auth/client';
import { forgetSearch } from '../search/kept';

/** The last lines of an account: the ones given, and signing out (spec 039, D2). */
export function SignOutRows({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [stuck, setStuck] = useState<'offline' | 'unknown' | null>(null);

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
    <>
      {stuck ? (
        // Here and not at the top of the page, which is out of sight from the last line of the menu.
        <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
          <Text className="text-ink">{t(`errors.${stuck}`)}</Text>
        </View>
      ) : null}
      <Rows>
        {children}
        <Row icon={LogOut} label={t('account.signOut')} onPress={leave} />
      </Rows>
    </>
  );
}
