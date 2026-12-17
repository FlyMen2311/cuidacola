import { useLocalSearchParams, useRouter } from 'expo-router';
import type { GenerateMetadataFunction, LoaderFunction } from 'expo-server';
import MapPin from 'lucide-react-native/icons/map-pin';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Rise } from '../../components/motion';
import { Page } from '../../components/page';
import { Screen } from '../../components/screen';
import { Loading } from '../../components/states';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { authClient } from '../../features/auth/client';
import { CancellationPolicy } from '../../features/bookings/cancellation-policy';
import { HomePhotos } from '../../features/gallery/home-photos';
import { photoUrl } from '../../features/media/photo';
import { ProfileReportForm, ReviewReportForm } from '../../features/reports/text-report-form';
import { useSitterReviews } from '../../features/reviews/api';
import { ReplyBlock, reviewMonth } from '../../features/reviews/reply-block';
import { ReviewComment } from '../../features/reviews/review-comment';
import { ReviewsExplained } from '../../features/reviews/reviews-explained';
import { RatingTag, Stars } from '../../features/reviews/stars';
import { findSitter, type PublicSitter } from '../../features/search/api';
import { loadSitter, sitterJsonLd, sitterMetadata } from '../../features/search/sitter-seo';
import { useSitterSeed } from '../../features/search/use-sitter-seed';
import { JsonLd } from '../../features/seo/json-ld';
import { noindex } from '../../features/seo/site';
import { joinList } from '../../features/sitter/join-list';
import { euros } from '../../features/sitter/money';
import { useThemeColor } from '../../hooks/use-theme-color';

const services = ['boarding', 'visits', 'walks'] as const;

// Run on the server, which is what makes the page readable without running any script (FR-011).
// Without a public sitter the page says so by itself; the 404 status comes from `server.mjs`.
export const loader: LoaderFunction = async (_request, params) => ({
  sitter: await loadSitter(String(params.id)),
});

export const generateMetadata: GenerateMetadataFunction = async (_request, params) => {
  const sitter = await loadSitter(String(params.id));
  return sitter ? sitterMetadata(sitter) : noindex('Cuidador no disponible');
};

/** A sitter, as anyone sees them. */
export default function SitterPage() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  // The server may have loaded the sitter already; then there is nothing to wait for.
  const seed = useSitterSeed();
  const [state, setState] = useState<Awaited<ReturnType<typeof findSitter>> | null>(
    seed === undefined ? null : seed ? { data: seed } : { failure: 'notFound' },
  );
  const seeded = useRef(seed !== undefined);
  const load = useCallback(async () => {
    setState(null);
    setState(await findSitter(id));
  }, [id]);
  useEffect(() => {
    if (seeded.current) {
      seeded.current = false;
      return;
    }
    load();
  }, [load]);

  if (state && 'data' in state) {
    return (
      <>
        <JsonLd data={sitterJsonLd(state.data)} />
        <Profile sitter={state.data} />
      </>
    );
  }
  return (
    <Screen
      back="/search"
      title={t(state?.failure === 'notFound' ? 'search.gone' : 'common.loading')}
      error={state && state.failure !== 'notFound' ? t(`errors.${state.failure}`) : null}
    >
      {state ? null : <Loading />}
      {state && state.failure !== 'notFound' ? (
        <Button label={t('common.retry')} onPress={load} />
      ) : null}
    </Screen>
  );
}

function Profile({ sitter }: { sitter: PublicSitter }) {
  const { t } = useTranslation();
  const router = useRouter();
  const session = authClient.useSession();
  const forest = useThemeColor('forest');
  const days = joinList(sitter.weekdays.map((day) => t(`offer.day.${day}`)));
  const offered = services.filter((service) => sitter.prices[service]);
  const cheapest = Math.min(...offered.map((service) => sitter.prices[service] ?? Infinity));
  const own = session.data?.user.id === sitter.id;
  const ask = (
    <Button
      label={t('bookings.ask')}
      onPress={() =>
        router.push(
          session.data
            ? { pathname: '/book', params: { sitter: sitter.id } }
            : { pathname: '/sign-in', params: { next: `/sitters/${sitter.id}` } },
        )
      }
    />
  );

  return (
    <Page
      back="/search"
      hero={
        <View className="h-60 w-full items-center justify-center bg-forest lg:h-72">
          <View className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-forest-deep" />
          <View className="absolute -bottom-20 -left-12 h-60 w-60 rounded-full bg-forest-deep" />
          <View className="h-40 w-40 overflow-hidden rounded-full border-4 border-sun-light lg:h-48 lg:w-48">
            <Avatar
              size="fill"
              uri={sitter.photo && photoUrl(sitter.photo)}
              name={sitter.firstName}
            />
          </View>
        </View>
      }
      footer={
        own ? null : (
          <View className="flex-row items-center gap-4">
            <View>
              <Text className="text-sm">{t('sitter.from')}</Text>
              <Text variant="headline">{euros(cheapest)}</Text>
            </View>
            <View className="flex-1">{ask}</View>
          </View>
        )
      }
      aside={
        own ? null : (
          <>
            <View>
              <Text className="text-sm">{t('sitter.from')}</Text>
              <Text variant="headline">{euros(cheapest)}</Text>
            </View>
            <View className="gap-2">
              {offered.map((service) => (
                <View key={service} className="flex-row items-center justify-between">
                  <Text className="text-sm text-ink">{t(`offer.price.${service}`)}</Text>
                  <Text className="font-semibold text-ink">
                    {euros(sitter.prices[service] ?? 0)}
                  </Text>
                </View>
              ))}
            </View>
            {ask}
            <View className="flex-row items-center gap-2">
              <ShieldCheck size={16} color={forest} />
              <Text className="flex-1 text-sm">{t('home.trust.held')}</Text>
            </View>
            <CancellationPolicy />
          </>
        )
      }
    >
      <Rise>
        <View className="gap-2">
          <Text variant="headline" accessibilityRole="header">
            {`${sitter.firstName} ${sitter.lastInitial}.`}
          </Text>
          <View className="flex-row flex-wrap items-center gap-x-4 gap-y-2">
            <View className="flex-row items-center gap-1">
              <MapPin size={16} color={forest} />
              <Text className="text-sm">{sitter.city}</Text>
            </View>
            {sitter.rating ? (
              <RatingTag rating={sitter.rating} />
            ) : (
              <Badge tone="sun" label={t('search.newSitter')} />
            )}
          </View>
          {sitter.cancellations.accepted > 0 ? (
            <View className="flex-row items-center gap-1">
              {sitter.cancellations.cancelled === 0 ? (
                <ShieldCheck size={16} color={forest} />
              ) : null}
              <Text className="flex-1 text-sm">
                {sitter.cancellations.cancelled === 0
                  ? t('sitter.noCancellations')
                  : t('sitter.cancellations', {
                      cancelled: sitter.cancellations.cancelled,
                      count: sitter.cancellations.accepted,
                    })}
              </Text>
            </View>
          ) : null}
        </View>
      </Rise>
      <HomePhotos photos={sitter.gallery} name={sitter.firstName} />

      <Rise order={1}>
        <Text className="text-base text-ink">{sitter.description}</Text>
      </Rise>

      <Rise order={2}>
        <View className={`gap-3 ${own ? '' : 'lg:hidden'}`}>
          {offered.map((service) => (
            <View
              key={service}
              className="flex-row items-center justify-between rounded-card bg-surface p-4 shadow-card"
            >
              <Text className="font-semibold text-ink">{t(`offer.price.${service}`)}</Text>
              <Text variant="title">{euros(sitter.prices[service] ?? 0)}</Text>
            </View>
          ))}
          {own ? null : <CancellationPolicy />}
        </View>
      </Rise>

      <Rise order={3}>
        <View className="flex-row flex-wrap gap-2">
          {sitter.pets.map((pet) => (
            <Badge key={pet} tone="forest" label={t(`offer.pet.${pet}`)} />
          ))}
          {sitter.dogSizes.map((size) => (
            <Badge key={size} label={t(`offer.size.${size}`)} />
          ))}
          <Badge tone="sun" label={t('search.facts.upTo', { count: sitter.maxPets })} />
          <Badge label={sitter.weekdays.length === 7 ? t('search.facts.everyDay') : days} />
        </View>
      </Rise>

      <Reviews id={sitter.id} sitterName={sitter.firstName} own={own} />
      {own ? null : <ProfileReportForm id={sitter.id} />}
    </Page>
  );
}

function Reviews({ id, sitterName, own }: { id: string; sitterName: string; own: boolean }) {
  const { t } = useTranslation();
  const state = useSitterReviews(id);
  if (!state || state.reviews.length === 0) return null;

  return (
    <View className="gap-3">
      <Text variant="title">{t('reviews.title')}</Text>
      <ReviewsExplained />
      {state.reviews.map((one) => (
        <View key={one.id} className="gap-1 rounded-card bg-surface p-4 shadow-card">
          <Stars value={one.rating} />
          <ReviewComment review={one} />
          <Text className="text-sm">
            {`${one.author} · ${reviewMonth.format(new Date(one.writtenAt))}`}
          </Text>
          <ReviewReportForm id={one.id} label={t('reviews.by', { name: one.author })} />
          {one.reply ? (
            <ReplyBlock
              own={own}
              label={t('reviews.replyBy', { name: sitterName })}
              reply={one.reply}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}
