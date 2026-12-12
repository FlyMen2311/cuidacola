import { type Href, Redirect, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '../../components/screen';
import { ErrorState, Loading } from '../../components/states';
import { authClient } from '../auth/client';
import { type Me, useMe } from './api';

/**
 * What every signed-in screen needs first: a session and my data. Handles loading, no
 * connection and signed out, so each screen only draws the good case.
 */
export function SignedIn({
  back,
  children,
}: {
  /** Where the back button of the loading and error screens leads; `null` on the tabs, which have none. */
  back?: Href | null;
  children: (me: Me, reload: () => void) => ReactNode;
}) {
  // Set by the server when a verification link is expired or already used.
  const { error: linkError } = useLocalSearchParams<{ error?: string }>();
  const session = authClient.useSession();

  if (session.isPending) return <LoadingScreen back={back} />;
  // A failed request is not the same as being signed out.
  if (session.error)
    return <Unavailable failure="offline" retry={() => session.refetch()} back={back} />;
  if (!session.data) return <Redirect href={linkError ? '/sign-in?expired=1' : '/sign-in'} />;
  return <WithMe back={back}>{children}</WithMe>;
}

function WithMe({
  back,
  children,
}: {
  back?: Href | null;
  children: (me: Me, reload: () => void) => ReactNode;
}) {
  const { state, reload } = useMe();
  if (!state) return <LoadingScreen back={back} />;
  if ('failure' in state) return <Unavailable failure={state.failure} retry={reload} back={back} />;
  return children(state.data, reload);
}

function LoadingScreen({ back }: { back?: Href | null }) {
  const { t } = useTranslation();
  return (
    <Screen title={t('common.loading')} back={back}>
      <Loading />
    </Screen>
  );
}

function Unavailable({
  failure,
  retry,
  back,
}: {
  failure: string;
  retry: () => void;
  back?: Href | null;
}) {
  const { t } = useTranslation();
  return (
    <Screen title={t('account.unavailable')} back={back}>
      <ErrorState message={t(`errors.${failure}`)} retry={retry} />
    </Screen>
  );
}
