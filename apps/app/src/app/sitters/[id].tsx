import { useLocalSearchParams, useRouter } from 'expo-router';
import type { GenerateMetadataFunction, LoaderFunction } from 'expo-server';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Rise } from '../../components/motion';
import { Page } from '../../components/page';
import { Screen } from '../../components/screen';
import { ErrorState, Loading } from '../../components/states';
import { Actions } from '../../components/ui/actions';
import { Avatar } from '../../components/ui/avatar';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { authClient } from '../../features/auth/client';
import { CancellationPolicy } from '../../features/bookings/cancellation-policy';
import { HomePhotos } from '../../features/gallery/home-photos';
import { photoUrl } from '../../features/media/photo';
import { useReport } from '../../features/reports/text-report-form';
import { type SitterReviews, useSitterReviews } from '../../features/reviews/api';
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
import { SERVICES, shownPrice } from '../../features/sitter/shown-price';
import { useThemeColor } from '../../hooks/use-theme-color';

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
        <Actions primary={<Button label={t('common.retry')} onPress={load} />} />
      ) : null}
    </Screen>
  );
}

function Profile({ sitter }: { sitter: PublicSitter }) {
  const { t } = useTranslation();
  const router = useRouter();
  const session = authClient.useSession();
  const forest = useThemeColor('forest');
  // What was looked for, when they come from the search: the price is the one its card showed.
  const asked = useLocalSearchParams<{ service?: string }>().service;
  const price = shownPrice(
    sitter.prices,
    SERVICES.find((service) => service === asked),
  );
  const report = useReport(
    'profile',
    sitter.id,
    t('textReport.profileOf', { name: sitter.firstName }),
  );
  const days = joinList(sitter.weekdays.map((day) => t(`offer.day.${day}`)));
  const offered = SERVICES.filter((service) => sitter.prices[service]);
  const own = session.data?.user.id === sitter.id;
  const home = sitter.gallery.length > 0;
  const photo = sitter.photo && photoUrl(sitter.photo);
  // Pressed before knowing whether they are signed in, it waits to know: taken for a stranger, they would be sent to
  // sign in and straight back here, as if the button did nothing.
  const [asking, setAsking] = useState(false);
  const signedIn = Boolean(session.data);
  const unknown = session.isPending;
  useEffect(() => {
    if (!asking || unknown) return;
    setAsking(false);
    router.push(
      signedIn
        ? { pathname: '/book', params: { sitter: sitter.id } }
        : { pathname: '/sign-in', params: { next: `/book?sitter=${sitter.id}` } },
    );
  }, [asking, unknown, signedIn, router, sitter.id]);
  const ask = (
    <Actions
      wide
      primary={
        <Button
          label={t('bookings.ask')}
          loading={asking && session.isPending}
          onPress={() => setAsking(true)}
        />
      }
    />
  );
  const cost = price ? (
    <View>
      {price.from ? <Text className="text-sm">{t('sitter.from')}</Text> : null}
      <Text variant="headline">{euros(price.cents)}</Text>
      <Text className="text-sm">{t(`sitter.unit.${price.service}`)}</Text>
    </View>
  ) : null;
  const prices = (
    <View className="gap-2">
      {offered.map((service) => (
        <View key={service} className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-ink text-sm">{t(`offer.price.${service}`)}</Text>
          <Text className="font-semibold text-ink">{euros(sitter.prices[service] ?? 0)}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <Page
      back="/search"
      barTitle={`${sitter.firstName} ${sitter.lastInitial}.`}
      photo={home}
      flush
      hero={
        home ? (
          <HomePhotos photos={sitter.gallery} name={sitter.firstName} />
        ) : (
          <View className="h-28 w-full bg-forest lg:h-36">
            <View className="absolute -top-16 -right-10 h-56 w-56 rounded-full bg-forest-deep" />
            <View className="absolute -bottom-20 -left-12 h-60 w-60 rounded-full bg-forest-deep" />
          </View>
        )
      }
      footer={
        own ? null : (
          <View className="flex-row items-center gap-4">
            {cost}
            <View className="flex-1">{ask}</View>
          </View>
        )
      }
      aside={
        own ? null : (
          <>
            {cost}
            {offered.length > 1 ? prices : null}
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
        <View>
          <View
            className={`relative z-10 flex-row items-start gap-4 ${home ? 'lg:items-center' : ''}`}
          >
            {/* A white ring sets the face apart from the band or the photo of the home (mockup). On a
                desktop the photos end in a row of small ones, which it would cover: it goes under. */}
            <View
              className={`-mt-12 shrink-0 rounded-full border-4 border-surface ${home ? 'lg:mt-0' : 'lg:-mt-16'}`}
            >
              <Avatar size="hero" uri={photo} name={sitter.firstName} />
            </View>
            <View className="flex-1 gap-1 pt-2 lg:pt-3">
              <Text
                variant="headline"
                accessibilityRole="header"
                className="lg:text-display"
                aria-level={1}
              >
                {`${sitter.firstName} ${sitter.lastInitial}.`}
              </Text>
              <View className="flex-row flex-wrap items-center gap-x-3 gap-y-1">
                {sitter.rating ? (
                  <RatingTag rating={sitter.rating} />
                ) : (
                  <Badge tone="sun" label={t('search.newSitter')} />
                )}
                <Text className="text-sm">{sitter.city}</Text>
              </View>
            </View>
            {own ? null : <View className="pt-2 lg:pt-3">{report.menu}</View>}
          </View>
          {own ? null : report.form}
        </View>
      </Rise>

      <Rise order={1}>
        <View className="flex-row flex-wrap gap-2">
          {sitter.pets.map((pet) => (
            <Badge key={pet} tone="forest" label={t(`offer.pet.${pet}`)} />
          ))}
          {sitter.dogSizes.map((size) => (
            <Badge key={size} label={t(`offer.size.${size}`)} />
          ))}
          <Badge label={t('search.facts.upTo', { count: sitter.maxPets })} />
          <Badge label={sitter.weekdays.length === 7 ? t('search.facts.everyDay') : days} />
        </View>
      </Rise>

      <Rise order={2}>
        <Text className="text-base text-ink">{sitter.description}</Text>
      </Rise>

      {sitter.cancellations.accepted > 0 ? (
        <View className="flex-row items-center gap-2">
          {sitter.cancellations.cancelled === 0 ? <ShieldCheck size={18} color={forest} /> : null}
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

      {/* A desktop has them next to the page. With one service, the bar at the bottom says it all. */}
      {own || offered.length > 1 ? (
        <View className={`rounded-card bg-surface p-4 shadow-card ${own ? '' : 'lg:hidden'}`}>
          {prices}
        </View>
      ) : null}

      <Reviews id={sitter.id} sitterName={sitter.firstName} own={own} />
      {own ? null : <CancellationPolicy className="lg:hidden" />}
    </Page>
  );
}

function Reviews({ id, sitterName, own }: { id: string; sitterName: string; own: boolean }) {
  const { t } = useTranslation();
  const { state, failure, reload } = useSitterReviews(id);
  // Without a word it would look as if nobody had rated them (spec 033).
  if (failure)
    return (
      <View className="gap-3">
        <Text variant="title" accessibilityRole="header">
          {t('reviews.title')}
        </Text>
        <ErrorState message={t(`errors.${failure}`)} retry={reload} />
      </View>
    );
  if (!state || state.reviews.length === 0) return null;

  return (
    <View className="gap-3">
      <Text variant="title" accessibilityRole="header">
        {t('reviews.title')}
      </Text>
      <ReviewsExplained />
      {state.reviews.map((one) => (
        <OneReview key={one.id} review={one} sitterName={sitterName} own={own} />
      ))}
    </View>
  );
}

type Review = SitterReviews['reviews'][number];

function OneReview({
  review,
  sitterName,
  own,
}: {
  review: Review;
  sitterName: string;
  own: boolean;
}) {
  const { t } = useTranslation();
  const report = useReport('review', review.id, t('reviews.by', { name: review.author }));
  return (
    <View className="gap-1 rounded-card bg-surface p-4 shadow-card">
      <View className="flex-row items-center justify-between">
        <Stars value={review.rating} />
        {report.menu}
      </View>
      <ReviewComment review={review} />
      <Text className="text-sm">
        {`${review.author} · ${reviewMonth.format(new Date(review.writtenAt))}`}
      </Text>
      {report.form}
      {review.reply ? (
        <ReplyBlock
          own={own}
          label={t('reviews.replyBy', { name: sitterName })}
          reply={review.reply}
        />
      ) : null}
    </View>
  );
}
