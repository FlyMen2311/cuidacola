import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { PressableScale } from '../../components/motion';
import { ErrorState, Loading } from '../../components/states';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { moment } from '../disputes/api';
import { photoUrl } from '../media/photo';
import { ReasonPicker } from '../reports/reason-picker';
import {
  decideAboutProfile,
  lift,
  type MeasuredProfile,
  type QueuedProfile,
  useProfileFile,
  useProfileQueue,
} from './api';
import { type Duration, DurationPicker, MONTH, untilOf } from './duration';
import { GalleryAt, type Looked, PhotoPicker } from './gallery-photos';
import {
  changedSince,
  HIDES,
  type HideChoice,
  hideChoices,
  measureChoices,
  OUTCOMES,
  outcomesOf,
  type ProfileFile,
  type ProfileMeasure,
  statusOf,
  takesPhotos,
  together,
} from './profile-decision';
import { QueueWorkspace, Waiting } from './queue-workspace';
import { Card, DecisionForm, Decisions, LeaveIt, Reports } from './text-file';

const nameOf = (one: { firstName: string; lastInitial: string }) =>
  `${one.firstName} ${one.lastInitial}.`;

/** The profiles of sitters that someone reported (spec 018, D9). */
export function ProfilesWorkspace({ selected }: { selected: string | null }) {
  const { t } = useTranslation();
  const { state, reload } = useProfileQueue();
  const queue = state && 'data' in state ? state.data : null;
  return (
    <QueueWorkspace
      tab="profiles"
      title={t('admin.profiles.title')}
      none={t('admin.profiles.none')}
      pick={t('admin.profiles.pick')}
      state={state}
      reload={reload}
      open={queue?.open.map((one) => (
        <ProfileCard key={one.sitterId} one={one} active={one.sitterId === selected}>
          <Waiting reports={one.reports} since={one.since} overdue={one.overdue} />
        </ProfileCard>
      ))}
      measuredTitle={t('admin.profiles.measured')}
      measured={queue?.measured.map((one) => (
        <ProfileCard key={one.sitterId} one={one} active={one.sitterId === selected}>
          <Standing one={one} />
        </ProfileCard>
      ))}
    >
      {selected ? <SelectedProfile key={selected} id={selected} onDecided={reload} /> : null}
    </QueueWorkspace>
  );
}

function ProfileCard({
  one,
  active,
  children,
}: {
  one: QueuedProfile | MeasuredProfile;
  active: boolean;
  children: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={() =>
        router.navigate({ pathname: '/admin/profiles/[id]', params: { id: one.sitterId } })
      }
      className={`flex-row items-center gap-3 rounded-card bg-surface p-4 shadow-card ${active ? 'border-2 border-forest' : ''}`}
    >
      <Avatar size="md" uri={one.photo && photoUrl(one.photo)} name={one.firstName} />
      <View className="flex-1 gap-1">
        <Text className="font-semibold text-ink">{nameOf(one)}</Text>
        {children}
      </View>
    </PressableScale>
  );
}

/** Whether the sitter corrected it: the team looks at what they changed (FR-009). */
function Standing({ one }: { one: MeasuredProfile }) {
  const { t } = useTranslation();
  const status = statusOf(one);
  return (
    <>
      <Text
        className={`self-start rounded-full px-3 py-1 font-semibold text-ink text-sm ${one.corrected ? 'bg-forest-soft' : 'bg-mist'}`}
      >
        {t(`admin.profiles.status.${status}`)}
      </Text>
      <Text className="text-sm">
        {t('admin.profiles.measuredOn', { date: moment(one.measuredAt) })}
      </Text>
    </>
  );
}

function SelectedProfile({ id, onDecided }: { id: string; onDecided: () => void }) {
  const { t } = useTranslation();
  const { state, reload } = useProfileFile(id);
  const [failure, setFailure] = useState<string | null>(null);
  if (!state) return <Loading />;
  if ('failure' in state) {
    return <ErrorState message={t(`errors.${state.failure}`)} retry={reload} />;
  }
  const { now, copies, reports, decisions, measure, suspension, visible } = state.data;
  const last = copies.at(-1);
  const changed = last ? changedSince(last, now) : [];
  const refresh = async () => {
    await reload();
    onDecided();
  };
  const liftNow = async () => {
    if (!suspension) return;
    const failed = await lift(suspension.id);
    setFailure(failed);
    if (!failed) await refresh();
  };
  const standing = [
    t(visible ? 'admin.profiles.visible' : 'admin.profiles.notVisible'),
    ...measure.hidden.map((part) => t(`admin.profiles.hiddenFor.${part}`)),
    ...(measure.photoRemoved ? [t('admin.profiles.photoRemoved')] : []),
    ...(measure.galleryRemoved ? [t('admin.profiles.galleryRemoved')] : []),
  ];

  return (
    <>
      <View className="flex-row flex-wrap gap-4">
        {copies.map((copy) => (
          <Version
            key={copy.id}
            title={t('admin.profiles.before', { date: moment(copy.createdAt) })}
            shown={copy}
            photo={copy.hasPhoto ? photoUrl(`/v1/admin/profile-copies/${copy.id}/photo`) : null}
            gallery={copiedGallery(copy)}
          />
        ))}
        <Version
          title={t('admin.profiles.now')}
          shown={now}
          photo={now.photo && photoUrl(now.photo)}
          gallery={now.gallery}
          note={
            changed.length > 0
              ? t('admin.profiles.changed', {
                  parts: changed.map((part) => t(`admin.profiles.part.${part}`)).join(', '),
                })
              : t('admin.profiles.same')
          }
        />
      </View>
      <Card title={t('admin.profiles.standing')}>
        {standing.map((one) => (
          <Text key={one} className="text-ink">
            {one}
          </Text>
        ))}
        {suspension ? (
          <>
            <Text className="font-semibold text-ink">
              {suspension.until
                ? t('admin.reports.suspendedUntil', { date: moment(suspension.until) })
                : t('admin.reports.suspended')}
            </Text>
            <Button variant="soft" label={t('admin.reports.lift')} onPress={liftNow} />
          </>
        ) : null}
        {failure ? (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {t(`errors.${failure}`)}
          </Text>
        ) : null}
      </Card>
      <Reports reports={reports} />
      <Decisions
        decisions={together(decisions).map(({ outcomes, ...one }) => ({
          ...one,
          title: outcomes.map((outcome) => t(`admin.profiles.outcome.${outcome}`)).join(' · '),
        }))}
      />
      <Decide
        // A new decision starts from an empty form.
        key={decisions.length}
        id={id}
        file={state.data}
        onDecided={refresh}
      />
    </>
  );
}

/** The copies have only one size of each photo, which is asked for with its position. */
const copiedGallery = (copy: ProfileFile['copies'][number]): Looked[] =>
  copy.gallery.map(({ position, caption, id }) => {
    const path = `/v1/admin/profile-copies/${copy.id}/gallery/${position}`;
    return {
      id: path,
      photo: path,
      small: path,
      width: 0,
      height: 0,
      caption,
      gone: id === null,
    };
  });

/** What anyone saw at one moment. */
function Version({
  title,
  shown,
  photo,
  gallery,
  note,
}: {
  title: string;
  shown: { firstName: string; lastInitial: string; city: string; description: string };
  photo: string | null;
  gallery: Looked[];
  note?: string;
}) {
  const { t } = useTranslation();
  return (
    <View className="min-w-64 flex-1">
      <Card title={title}>
        {note ? <Text className="rounded-control bg-mist p-3 text-ink">{note}</Text> : null}
        {photo ? (
          <View className="h-48 w-48">
            <Avatar key={photo} size="fill" square uri={photo} name={shown.firstName} />
          </View>
        ) : (
          <Text className="text-sm">{t('admin.profiles.noPhoto')}</Text>
        )}
        <Text className="font-semibold text-ink">{`${nameOf(shown)} · ${shown.city}`}</Text>
        <Text className="text-ink">{shown.description}</Text>
        <GalleryAt photos={gallery} name={shown.firstName} />
      </Card>
    </View>
  );
}

function Decide({
  id,
  file,
  onDecided,
}: {
  id: string;
  file: ProfileFile;
  onDecided: () => Promise<void>;
}) {
  const { t } = useTranslation();
  const parts = hideChoices(file.measure.hidden);
  const [hide, setHide] = useState<HideChoice | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [duration, setDuration] = useState<Duration>(MONTH);
  if (file.conflict) {
    const waiting = file.reports.some((one) => one.open);
    return (
      <LeaveIt text={t(waiting ? 'admin.profiles.conflict' : 'admin.profiles.conflictUndo')} />
    );
  }
  const choices = measureChoices(file.options);
  if (choices.length === 0) return <Text>{t('admin.texts.nothing')}</Text>;

  // One of those chosen may be gone when the file is read again.
  const there = picked.filter((id) => file.now.gallery.some((one) => one.id === id));
  const photosFor = (measure: ProfileMeasure) => (takesPhotos(measure, file.options) ? there : []);
  const hides = (measure: ProfileMeasure) => OUTCOMES[measure].includes('hidden');
  const more = (measure: ProfileMeasure) => {
    if (measure === 'suspended') return <DurationPicker value={duration} onChange={setDuration} />;
    return (
      <>
        {hides(measure) ? (
          <>
            <Text variant="label">{t('admin.profiles.hideLabel')}</Text>
            <ReasonPicker
              label={t('admin.profiles.hideLabel')}
              options={parts.map((one) => ({ value: one, label: t(`admin.profiles.hide.${one}`) }))}
              value={hide}
              onChange={setHide}
            />
          </>
        ) : null}
        {takesPhotos(measure, file.options) ? (
          <PhotoPicker
            label={t(
              measure === 'gallery_removed'
                ? 'admin.profiles.pickPhotos'
                : 'admin.profiles.pickPhotosToo',
            )}
            photos={file.now.gallery}
            value={there}
            onChange={setPicked}
          />
        ) : null}
      </>
    );
  };

  return (
    <DecisionForm
      options={choices.map((one) => ({
        value: one,
        label: t(`admin.profiles.choose.${one}`),
        recorded: outcomesOf(one, photosFor(one))
          .map((outcome) =>
            outcome === 'gallery_removed'
              ? `${t('admin.profiles.outcome.gallery_removed')} (${photosFor(one).length})`
              : t(`admin.profiles.outcome.${outcome}`),
          )
          .join(' · '),
        hint: t(
          one === 'kept' || one === 'suspended'
            ? `admin.profiles.reasonFor.${one}`
            : 'admin.profiles.reasonFor.other',
        ),
        more: more(one),
      }))}
      problem={(measure) => {
        if (hides(measure) && !hide) return 'profileHide';
        return measure === 'gallery_removed' && there.length === 0 ? 'profilePhotos' : null;
      }}
      send={(measure, reason) =>
        decideAboutProfile(id, {
          outcomes: outcomesOf(measure, photosFor(measure)),
          photos: photosFor(measure),
          reason,
          version: file.version,
          ...(hides(measure) && hide && { hide: HIDES[hide] }),
          ...(measure === 'suspended' && { until: untilOf(duration) }),
        })
      }
      onDecided={onDecided}
    />
  );
}
