import type { Href } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useDesktop } from '../hooks/use-desktop';
import { AuthPage } from './auth-page';
import { Rise } from './motion';
import { Page } from './page';
import { Text } from './ui/text';

type Props = {
  title: string;
  subtitle?: string;
  error?: string | null;
  /** A picture for the top of the page: it turns the header into a band of the brand colour. */
  art?: ReactNode;
  /** Where the back button leads; the welcome screen by default. */
  back?: Href | null;
  /** An entry screen: on a desktop the brand takes half the page and the form the other half. */
  split?: boolean;
  /** Cards side by side on a desktop, for a list of things (see `Page`). */
  columns?: boolean | 2;
  /** In the account on a desktop, what goes beside the form (see `Page`). */
  side?: ReactNode;
  /** A part of the account: beside its menu on a desktop (spec 023). */
  account?: boolean;
  /** Outside the account, a card beside the page on a desktop, from the logo's edge (see `Page`). */
  aside?: ReactNode;
  children: ReactNode;
};

/**
 * Layout of the form screens (spec 013). With a picture the title sits on a green band, which
 * welcomes the person on the entry screens; without one the header is compact, like the rest.
 */
export function Screen({
  title,
  subtitle,
  error,
  art,
  back = '/',
  split,
  columns,
  side,
  account,
  aside,
  children,
}: Props) {
  const desktop = useDesktop();
  if (art && split) {
    return (
      <AuthPage title={title} subtitle={subtitle} error={error} art={art} back={back}>
        {children}
      </AuthPage>
    );
  }
  if (art) {
    return (
      <Page
        back={back}
        title={title}
        intro={subtitle}
        heroOnPhone
        account={account}
        side={side}
        aside={aside}
        error={error}
        hero={
          <View className="w-full items-center gap-3 bg-forest px-6 pt-16 pb-14">
            <View className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-forest-deep" />
            <View className="absolute -bottom-20 -left-12 h-52 w-52 rounded-full bg-forest-deep" />
            {art}
            <Text
              variant="headline"
              accessibilityRole="header"
              className="text-center text-cream"
              aria-level={1}
            >
              {title}
            </Text>
            {subtitle ? <Text className="text-center text-cream">{subtitle}</Text> : null}
          </View>
        }
      >
        <Rise>
          <View className="gap-4">{children}</View>
        </Rise>
      </Page>
    );
  }

  return (
    <Page
      back={back}
      title={title}
      error={error}
      columns={columns}
      side={side}
      account={account}
      intro={side && account && desktop ? subtitle : undefined}
    >
      {subtitle && !(side && account && desktop) ? (
        <Text className={columns ? 'col-span-full' : ''}>{subtitle}</Text>
      ) : null}
      {/* A list's cards are the cells of the grid themselves; each one rises by itself. */}
      {columns ? (
        children
      ) : (
        <Rise>
          <View className="gap-4">{children}</View>
        </Rise>
      )}
    </Page>
  );
}
