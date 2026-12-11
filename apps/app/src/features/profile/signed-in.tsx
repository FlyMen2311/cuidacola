import { Redirect, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';

import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { useThemeColor } from '../../hooks/use-theme-color';
import { authClient } from '../auth/client';
import { type Me, useMe } from './api';

/**
 * What every signed-in screen needs first: a session and my data. Handles loading, no
 * connection and signed out, so each screen only draws the good case.
 */
export function SignedIn({ children }: { children: (me: Me, reload: () => void) => ReactNode }) {
  // Set by the server when a verification link is expired or already used.
  const { error: linkError } = useLocalSearchParams<{ error?: string }>();
  const session = authClient.useSession();

  if (session.isPending) return <Loading />;
  // A failed request is not the same as being signed out.
  if (session.error) return <Unavailable failure="offline" retry={() => session.refetch()} />;
  if (!session.data) return <Redirect href={linkError ? '/sign-in?expired=1' : '/sign-in'} />;
  return <WithMe>{children}</WithMe>;
}

function WithMe({ children }: { children: (me: Me, reload: () => void) => ReactNode }) {
  const { state, reload } = useMe();
  if (!state) return <Loading />;
  if ('failure' in state) return <Unavailable failure={state.failure} retry={reload} />;
  return children(state.data, reload);
}

function Loading() {
  const { t } = useTranslation();
  const forest = useThemeColor('forest');
  return (
    <Screen title={t('common.loading')}>
      <ActivityIndicator size="large" color={forest} />
    </Screen>
  );
}

function Unavailable({ failure, retry }: { failure: string; retry: () => void }) {
  const { t } = useTranslation();
  return (
    <Screen title={t('account.unavailable')} error={t(`errors.${failure}`)}>
      <Button label={t('common.retry')} onPress={retry} />
    </Screen>
  );
}
