import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, type ScrollViewInstance, View } from 'react-native';
import { PressableScale, Rise, Skeleton } from '../../components/motion';
import { Page } from '../../components/page';
import { MAIN_ID } from '../../components/skip-link';
import { EmptyState } from '../../components/states';
import { Actions } from '../../components/ui/actions';
import { Button } from '../../components/ui/button';
import { ChipGroup } from '../../components/ui/chip-group';
import { Text } from '../../components/ui/text';
import { TextField } from '../../components/ui/text-field';
import { authClient } from '../../features/auth/client';
import { myPostalCode } from '../../features/profile/api';
import { findSitters, type Query, type Result } from '../../features/search/api';
import { keepSearch, keptSearch } from '../../features/search/kept';
import { AreaButton } from '../../features/search/map/area-button';
import { MapScreen } from '../../features/search/map/map-screen';
import type { Area } from '../../features/search/map/map-style';
import { ResultsMap } from '../../features/search/map/results-map';
import { ResultCard } from '../../features/search/result-card';
import { searchSchema } from '../../features/search/schema';
import { type ResultsView, ViewToggle } from '../../features/search/view-toggle';
import { takeWish } from '../../features/search/wish';
import { page } from '../../features/seo/site';
import { isWriting } from '../../hooks/is-writing';
import { useDesktop } from '../../hooks/use-desktop';
import { useThemeColor } from '../../hooks/use-theme-color';

const services = ['', 'boarding', 'visits', 'walks'] as const;
const pets = ['', 'dog', 'cat', 'other'] as const;
const sizes = ['', 'small', 'medium', 'large'] as const;
const sorts = ['best', 'distance', 'rating'] as const;
const radii = ['5', '10', '25', '50'] as const;

type Found = { query: Query; sitters: Result[]; hasMore: boolean };

/** Looking for a sitter needs no account. */
export const generateMetadata = () =>
  page(
    'Busca cuidador',
    'Busca cuidadores de mascotas por código postal: alojamiento, visitas a domicilio y paseos, con precios y valoraciones.',
  );

export default function Search() {
  const { t } = useTranslation();
  const session = authClient.useSession();
  // A link may bring what to look for, as the one to find another sitter does.
  const asked = useLocalSearchParams<{ service?: string; pet?: string }>();
  // What comes in a link is shown: the filters open when one of them was asked for.
  const [filtering, setFiltering] = useState(Boolean(asked.pet));
  // The form gives way to the results once there are some, and comes back when asked.
  const [editing, setEditing] = useState(true);
  const forest = useThemeColor('forest');
  const [found, setFound] = useState<Found | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<ResultsView>('list');
  // Where the map was left after someone moved it: a search for that part is one tap away.
  const [moved, setMoved] = useState<Area | null>(null);
  const desktop = useDesktop();
  // The sitter the mouse is over; the map next to the list marks them (desktop only).
  const [pointed, setPointed] = useState<string | null>(null);
  // Where each card is in the list, so that a pin on the map can bring the list to its card.
  const rows = useRef<Record<string, number>>({});
  const list = useRef<ScrollViewInstance>(null);
  const { control, handleSubmit, setValue, getValues, reset } = useForm({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      postalCode: '',
      service: (services.find((one) => one === asked.service) ?? '') as (typeof services)[number],
      pet: (pets.find((one) => one === asked.pet) ?? '') as (typeof pets)[number],
      dogSize: '' as const,
      radiusKm: '25' as const,
      sort: 'best' as const,
      maxPrice: '',
    },
  });
  const [service, pet] = useWatch({ control, name: ['service', 'pet'] });
  // Only the latest search may write: an older, slower answer must not replace it.
  const latest = useRef(0);

  const run = async (query: Query, before: Result[] = []) => {
    const turn = ++latest.current;
    setLoading(true);
    const result = await findSitters(query);
    if (turn !== latest.current) return;
    setLoading(false);
    if ('failure' in result) {
      setFailure(result.failure);
      // Results of another search would read as answers to this one.
      if (!query.page) setFound(null);
      return;
    }
    setFailure(null);
    setMoved(null);
    if (!query.page) setEditing(false);
    setFound({
      query,
      sitters: [...before, ...result.data.sitters],
      hasMore: result.data.hasMore,
    });
  };

  const from = {
    link: `${asked.service ?? ''}/${asked.pet ?? ''}`,
    who: session.data?.user.id ?? null,
  };
  const look = handleSubmit((query) => run(query));
  const search = handleSubmit((query) => {
    keepSearch(getValues(), from);
    return run(query);
  });

  // The same wishes, but around the part of the map in view instead of a postal code.
  const searchHere = () => {
    if (!moved || !found) return;
    const { postalCode: _gone, page: _first, ...wishes } = found.query;
    run({ ...wishes, ...moved });
  };

  // What was asked on the welcome screen is already being looked for on arriving.
  const arrive = useRef(() => {});
  arrive.current = () => {
    const wish = takeWish();
    if (!wish) return;
    setValue('postalCode', wish.postalCode);
    setValue('service', wish.service);
    search();
  };
  useFocusEffect(useCallback(() => arrive.current(), []));

  // Reloading the page brings back what was being looked at, once it is known who is here.
  const known = !session.isPending;
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, on arriving.
  useEffect(() => {
    if (!known || getValues('postalCode')) return;
    const kept = keptSearch(from);
    if (!kept) return;
    reset(kept);
    look();
  }, [known]);

  // Someone with a profile lands on the sitters around them.
  const signedIn = Boolean(session.data);
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the session shows up.
  useEffect(() => {
    if (!signedIn) return;
    myPostalCode().then((postalCode) => {
      if (!postalCode || getValues('postalCode') || isWriting()) return;
      setValue('postalCode', postalCode);
      look();
    });
  }, [signedIn]);

  const [postal, serviceNow, radius] = useWatch({
    control,
    name: ['postalCode', 'service', 'radiusKm'],
  });
  const aroundMap = found?.query.lat !== undefined;
  const summary = [
    aroundMap ? t('search.mapArea') : postal,
    t(`search.service.${serviceNow || 'any'}`),
    `${aroundMap ? found?.query.radiusKm : radius} km`,
  ].join(' · ');

  const summaryPill =
    found && !editing ? (
      <PressableScale
        accessibilityRole="button"
        // The visible text first, then what pressing it does.
        accessibilityLabel={`${summary}. ${t('search.change')}`}
        onPress={() => {
          setEditing(true);
          setView('list');
        }}
        className="flex-row items-center gap-3 rounded-full bg-surface px-5 py-3 shadow-card"
      >
        <Text className="flex-1 font-semibold text-ink" numberOfLines={1}>
          {summary}
        </Text>
        <SlidersHorizontal size={20} color={forest} />
      </PressableScale>
    ) : null;
  const canMap = Boolean(found && !editing && found.sitters.length > 0);

  // On the map the screen does not scroll, so it is not a `Page`.
  if (!desktop && canMap && view === 'map' && found) {
    return (
      <MapScreen
        sitters={found.sitters}
        service={found.query.service}
        onMoved={setMoved}
        areaButton={<AreaButton visible={moved !== null} loading={loading} onPress={searchHere} />}
        header={
          <>
            {summaryPill}
            <ViewToggle value={view} onChange={setView} />
          </>
        }
      />
    );
  }

  const content = (
    <>
      {editing ? (
        <View className="gap-4 rounded-card bg-surface p-4 shadow-card">
          <TextField
            control={control}
            name="postalCode"
            autoComplete="postal-code"
            label={t('search.postalCode')}
            keyboardType="number-pad"
            maxLength={5}
            returnKeyType="search"
            onSubmitEditing={() => search()}
          />
          <ChipGroup
            single
            control={control}
            name="service"
            label={t('search.serviceLabel')}
            options={services.map((value) => ({
              value,
              label: t(`search.service.${value || 'any'}`),
              name: value ? undefined : t('search.service.anyName'),
            }))}
          />
          {filtering ? (
            <>
              <ChipGroup
                single
                control={control}
                name="pet"
                label={t('search.petLabel')}
                options={pets.map((value) => ({
                  value,
                  label: t(`search.pet.${value || 'any'}`),
                  name: value ? undefined : t('search.pet.anyName'),
                }))}
              />
              {pet === 'dog' ? (
                <ChipGroup
                  single
                  control={control}
                  name="dogSize"
                  label={t('pets.sizeLabel')}
                  options={sizes.map((value) => ({
                    value,
                    label: t(`search.size.${value || 'any'}`),
                    name: value ? undefined : t('search.size.anyName'),
                  }))}
                />
              ) : null}
              <ChipGroup
                single
                control={control}
                name="radiusKm"
                label={t('search.radius')}
                options={radii.map((value) => ({ value, label: `${value} km` }))}
              />
              <ChipGroup
                single
                control={control}
                name="sort"
                label={t('search.sortLabel')}
                options={sorts.map((value) => ({ value, label: t(`search.sort.${value}`) }))}
              />
              {service ? (
                <TextField
                  control={control}
                  name="maxPrice"
                  label={t('search.maxPrice')}
                  keyboardType="decimal-pad"
                  maxLength={6}
                />
              ) : null}
            </>
          ) : null}
          <Actions
            primary={<Button label={t('search.go')} onPress={() => search()} loading={loading} />}
            secondary={
              <Button
                variant="ghost"
                label={t(filtering ? 'search.fewer' : 'search.more')}
                onPress={() => setFiltering(!filtering)}
              />
            }
          />
        </View>
      ) : null}
      {loading && !found ? (
        <View className="gap-3">
          <Skeleton className="h-32 rounded-card" />
          <Skeleton className="h-32 rounded-card" />
        </View>
      ) : null}

      {found?.sitters.length === 0 ? (
        <EmptyState kind="cat" title={t('search.noneTitle')} text={t('search.none')} />
      ) : null}
      {/* Two columns on a tablet; the desktop has its own column and a phone has one. */}
      <View className={desktop ? 'gap-4' : 'gap-4 sm:flex-row sm:flex-wrap'}>
        {found?.sitters.map((sitter, index) => (
          <View
            key={sitter.id}
            className={desktop ? '' : 'w-full sm:w-[48.5%]'}
            onLayout={(event) => {
              rows.current[sitter.id] = event.nativeEvent.layout.y;
            }}
          >
            <Rise order={index % 5}>
              <ResultCard
                sitter={sitter}
                service={found.query.service}
                first={index < 2}
                active={desktop && pointed === sitter.id}
                onHover={(over) => desktop && setPointed(over ? sitter.id : null)}
              />
            </Rise>
          </View>
        ))}
      </View>
      {found?.hasMore ? (
        <Button
          variant="ghost"
          label={t('search.next')}
          loading={loading}
          onPress={() => run({ ...found.query, page: (found.query.page ?? 1) + 1 }, found.sitters)}
        />
      ) : null}
      <Text className="pt-4 text-center text-sm">{t('search.credit')}</Text>
    </>
  );

  // From the desktop width up the list and the map are side by side, each with its own scroll. Without
  // results there is nothing to put on the map, so there is one column (spec 020, D14).
  if (desktop && found && found.sitters.length > 0) {
    return (
      <View nativeID={MAIN_ID} role="main" tabIndex={-1} className="flex-1 bg-cream outline-none">
        <View className="w-full max-w-page flex-1 flex-row self-center">
          <ScrollView
            className="w-[520px]"
            style={{ flexGrow: 0, flexShrink: 0 }}
            contentContainerClassName="gap-4 px-8 py-6"
            keyboardShouldPersistTaps="handled"
          >
            <Text
              variant="headline"
              accessibilityRole="header"
              className="lg:text-display"
              aria-level={1}
            >
              {t('search.title')}
            </Text>
            {failure ? (
              <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
                <Text className="text-ink">{t(`errors.${failure}`)}</Text>
              </View>
            ) : null}
            {summaryPill}
            {content}
          </ScrollView>
          <View className="flex-1 py-4 pr-8 pl-0">
            <View className="flex-1 overflow-hidden rounded-card bg-mist">
              <ResultsMap
                sitters={found.sitters}
                selectedId={pointed}
                onSelect={(id) => {
                  setPointed(id);
                  list.current?.scrollTo({
                    y: Math.max(0, (rows.current[id] ?? 0) - 16),
                    animated: true,
                  });
                }}
                onMoved={setMoved}
                recentre={false}
                reducedMotion={false}
              />
              <AreaButton
                visible={moved !== null && !editing}
                loading={loading}
                onPress={searchHere}
              />
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <Page back={null} wide title={t('search.title')} error={failure && t(`errors.${failure}`)}>
      {summaryPill}
      {canMap ? <ViewToggle value={view} onChange={setView} /> : null}
      {content}
    </Page>
  );
}
