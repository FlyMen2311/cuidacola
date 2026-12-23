import { type Href, Redirect, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '../../components/screen';
import { ErrorState, Loading } from '../../components/states';
import { authClient } from '../auth/client';
import { ConsentStep } from '../auth/consent-step';
import { type Me, useMe } from './api';
import { MeContext } from './me-context';

/**
 * What every signed-in screen needs first: a session and my data. Handles loading, no
 * connection and signed out, so each screen only draws the good case.
 */
export function SignedIn({
  back,
  title,
  children,
}: {
  /**
   * Where the back button of the loading and error screens leads: the same place as once loaded, or whoever presses it
   * early ends up somewhere else. `null` on the tabs, which have none.
   */
  back: Href | null;
  /** The title the screen will have, so that the placeholders and an error show it already. */
  title?: string;
  children: (me: Me, reload: () => void) => ReactNode;
}) {
  // Set by the server when a verification link is expired or already used.
  const { error: linkError } = useLocalSearchParams<{ error?: string }>();
  const session = authClient.useSession();

  if (session.isPending) return <LoadingScreen back={back} title={title} />;
  // A failed request is not the same as being signed out, and what was already here stays (spec 033): with it goes what
  // the person was writing. A session that is really over comes without data, so it does not stop here.
  if (session.error && !session.data)
    return (
      <Unavailable failure="offline" retry={() => session.refetch()} back={back} title={title} />
    );
  if (!session.data) return <Redirect href={linkError ? '/sign-in?expired=1' : '/sign-in'} />;
  return (
    <WithMe back={back} title={title}>
      {children}
    </WithMe>
  );
}

function WithMe({
  back,
  title,
  children,
}: {
  back?: Href | null;
  title?: string;
  children: (me: Me, reload: () => void) => ReactNode;
}) {
  const { state, reload } = useMe();
  // The account says that the session is over: asking for it again finds out, and leads to signing in.
  const { refetch } = authClient.useSession();
  const over = state && 'failure' in state && state.status === 401;
  useEffect(() => {
    if (over) refetch();
  }, [over, refetch]);
  if (!state) return <LoadingScreen back={back} title={title} />;
  if ('failure' in state)
    return <Unavailable failure={state.failure} retry={reload} back={back} title={title} />;
  // An account made with Google has accepted nothing yet.
  if (!state.data.account.consented) return <ConsentStep onDone={reload} />;
  return (
    <MeContext.Provider value={{ me: state.data, reload }}>
      {children(state.data, reload)}
    </MeContext.Provider>
  );
}

function LoadingScreen({ back, title }: { back?: Href | null; title?: string }) {
  const { t } = useTranslation();
  return (
    <Screen title={title ?? t('common.loading')} back={back}>
      <Loading />
    </Screen>
  );
}

function Unavailable({
  failure,
  retry,
  back,
  title,
}: {
  failure: string;
  retry: () => void;
  back?: Href | null;
  title?: string;
}) {
  const { t } = useTranslation();
  return (
    <Screen title={title ?? t('account.unavailable')} back={back}>
      <ErrorState message={t(`errors.${failure}`)} retry={retry} />
    </Screen>
  );
}
