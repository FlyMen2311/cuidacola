import { useLocalSearchParams, useRouter } from 'expo-router';
import Briefcase from 'lucide-react-native/icons/briefcase';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Euro from 'lucide-react-native/icons/euro';
import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View, type ViewInstance } from 'react-native';

import { Celebration } from '../../components/celebration';
import { Rise, Skeleton } from '../../components/motion';
import { ErrorState } from '../../components/states';
import { Actions } from '../../components/ui/actions';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Fold } from '../../components/ui/fold';
import { Text } from '../../components/ui/text';
import { BlockSection } from '../blocks/block-section';
import { useDispute } from '../disputes/api';
import { DisputeSection } from '../disputes/dispute-section';
import { photoUrl } from '../media/photo';
import { MoneyLine, PayNow, useMoney } from '../payments/booking-money';
import { PayoutSetup } from '../payments/payout-setup';
import { PetPicture } from '../pets/pet-picture';
import { ReportSection } from '../reports/report-section';
import { useBookingReview } from '../reviews/api';
import { ReviewForm, ReviewsFold } from '../reviews/review-section';
import { answer, type Booking } from './api';
import { BeforeAnswering } from './before-answering';
import { period, shownMoment, today } from './calendar';
import { CancelSection } from './cancel-section';
import { DetailRow } from './detail-row';
import { nextStep } from './next-step';
import { StatusTag } from './status';
import { SubstitutesSection } from './substitutes-section';

/** «el pago, la disputa y la valoración» */
const listed = (parts: string[], and: string) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} ${and} ${parts.at(-1)}`;

/**
 * A booking, on a phone page or in the desktop panel (spec 020, D7 and D8): how it is and the one thing to do,
 * what was agreed in one box, and what goes wrong now and then behind «Ayuda con esta reserva».
 */
export function BookingDetail({
  booking,
  reload,
  inChat = false,
}: {
  booking: Booking;
  reload: () => Promise<void>;
  /** Beside the conversation itself, where a button to open it would only point to itself. */
  inChat?: boolean;
}) {
  const { sent } = useLocalSearchParams<{ sent?: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const now = useRef<ViewInstance>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // Bumped when a dispute is opened or answered, so that the money reads itself again.
  const [moneyVersion, setMoneyVersion] = useState(0);
  const [justPaid, setJustPaid] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const { id, role, other } = booking;
  const name = other.firstName;
  const cancelled = booking.status === 'cancelled';
  const money = useMoney({
    id,
    cancelled,
    refresh: moneyVersion,
    onChange: (status) => {
      if (status === 'held') setJustPaid(true);
      reload();
    },
  });
  const disputes = useDispute(id);
  const reviewing = useBookingReview(id);
  // One notice for all that did not load: three in a row would say the same.
  // It names only what can exist: a dispute or a review needs the care to be over (spec 033, FR-004).
  const answered = booking.status !== 'requested' && booking.status !== 'declined';
  const over = booking.status === 'completed';
  const replaced = cancelled && booking.cancelledBy === 'sitter' && role === 'owner';
  const [substitutesKnown, setSubstitutesKnown] = useState(false);
  const onSubstitutes = useCallback(() => setSubstitutesKnown(true), []);
  /**
   * Each part arrives in its own time, and would push down what is already there, away from a finger about to
   * press it. So what depends on them comes out at once, in its place, when all have answered (spec 042).
   */
  const waiting =
    (answered && !money.answered) ||
    (over && !(disputes.answered && reviewing.answered)) ||
    (replaced && !substitutesKnown);

  const dispute = waiting ? null : (disputes.state?.dispute ?? null);
  const disputed = dispute !== null && dispute.status !== 'resolved';
  const reviews = waiting ? null : reviewing.state;
  const canReview = booking.status === 'completed' && Boolean(reviews?.canReview);
  const { says, action } = nextStep(booking, { canReview, disputed, today: today() });

  const unread = [
    {
      part: 'payment',
      exists: answered || action === 'answer',
      failed: money.unread,
      reload: money.reload,
    },
    { part: 'dispute', exists: over, failed: disputes.failure, reload: disputes.reload },
    { part: 'review', exists: over, failed: reviewing.failure, reload: reviewing.reload },
  ].filter((one) => one.exists && one.failed);

  const say = async (status: 'accepted' | 'declined') => {
    setBusy(status);
    const result = await answer(id, status);
    setFailure('failure' in result ? result.failure : null);
    await reload();
    setBusy(null);
  };

  const write = inChat ? null : (
    <Actions
      primary={
        <Button
          variant={action === 'write' ? 'primary' : 'soft'}
          label={
            booking.unread
              ? t('chat.openUnread', { count: booking.unread })
              : action === null
                ? t('chat.read')
                : t('chat.open', { name })
          }
          onPress={() => router.push({ pathname: '/chat', params: { booking: id } })}
        />
      }
    />
  );
  const disputeBlock = (
    <DisputeSection
      id={id}
      disputes={disputes}
      onChanged={() => {
        setMoneyVersion((now) => now + 1);
        reload();
      }}
    />
  );

  return (
    <>
      {failure ? (
        <View accessibilityRole="alert" className="rounded-control bg-coral-soft p-4">
          <Text className="text-ink">{t(`errors.${failure}`)}</Text>
        </View>
      ) : null}
      <Rise>
        <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
          <View ref={now} tabIndex={-1} className="gap-2 outline-none web:scroll-my-24">
            <StatusTag status={booking.status} />
            <Text variant="title" accessibilityRole="header">
              {t(`bookings.says.${says}`, { name })}
            </Text>
          </View>
          {says === 'waitPayment' && booking.payBy ? (
            <Text className="text-ink">
              {t('bookings.payWaiting', { when: shownMoment(booking.payBy) })}
            </Text>
          ) : null}
          {booking.status === 'requested' ? (
            <BeforeAnswering
              role={role}
              lastDay={booking.from}
              money={money}
              totalCents={booking.totalCents}
            />
          ) : null}
          {action === 'pay' && !waiting ? <PayNow money={money} payBy={booking.payBy} /> : null}
          {action === 'answer' ? (
            <Actions
              primary={
                <Button
                  label={t('bookings.accept')}
                  loading={busy === 'accepted'}
                  onPress={() => say('accepted')}
                />
              }
              secondary={
                booking.choices.includes('declined') ? (
                  <Button
                    variant="critical"
                    label={t('bookings.decline')}
                    loading={busy === 'declined'}
                    onPress={() => say('declined')}
                  />
                ) : undefined
              }
            />
          ) : null}
          {action === 'review' ? (
            reviewOpen ? (
              <ReviewForm focused id={id} role={role} reviewing={reviewing} />
            ) : (
              <Actions
                primary={
                  <Button
                    label={t('reviews.write', { name })}
                    onPress={() => setReviewOpen(true)}
                  />
                }
              />
            )
          ) : null}
          {/* What there is to do may still change, and goes over the button to write. */}
          {waiting && (over || action === 'pay') ? (
            <Skeleton className="h-12 rounded-full" />
          ) : (
            write
          )}
        </View>
      </Rise>
      {unread.length > 0 && !waiting ? (
        <ErrorState
          message={t('bookings.unread', {
            parts: listed(
              unread.map(({ part }) => t(`bookings.part.${part}`)),
              t('common.and'),
            ),
          })}
          retry={() => {
            for (const one of unread) one.reload();
          }}
        />
      ) : null}
      {sent && booking.status === 'requested' ? (
        <Celebration title={t('bookings.sentTitle')} body={t('bookings.sentBody')} />
      ) : null}
      {justPaid ? (
        <Celebration title={t('bookings.paidTitle')} body={t('bookings.paidBody')} />
      ) : null}
      {disputed ? disputeBlock : null}
      {replaced ? <SubstitutesSection booking={booking} onAnswer={onSubstitutes} /> : null}

      <Rise order={1}>
        <View className="gap-3 rounded-card bg-surface p-4 shadow-card">
          <View className="flex-row items-center gap-3">
            <Avatar size="md" uri={other.photo && photoUrl(other.photo)} name={name} />
            <View className="flex-1">
              <Text variant="title" numberOfLines={1}>
                {`${name} ${other.lastInitial}.`}
              </Text>
              <Text className="text-sm">{other.city}</Text>
            </View>
          </View>
          <DetailRow
            icon={Briefcase}
            label={t('bookings.detail.service')}
            value={t(`sitter.${booking.service}`)}
          />
          <DetailRow
            icon={CalendarDays}
            label={t('bookings.detail.dates')}
            value={period(booking.from, booking.to)}
          />
          {booking.pets.map((pet, index) => (
            <DetailRow
              // biome-ignore lint/suspicious/noArrayIndexKey: a stored copy that never reorders.
              key={index}
              picture={<PetPicture size="sm" pet={pet} />}
              label={t('bookings.detail.pet')}
              value={pet.name}
            >
              <Text className="text-sm">
                {[t(`pets.species.${pet.species}`), pet.size && t(`pets.size.${pet.size}`)]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              {pet.notes ? <Text className="text-ink text-sm">{pet.notes}</Text> : null}
            </DetailRow>
          ))}
          {booking.message ? <Text className="text-ink">{`“${booking.message}”`}</Text> : null}
          <View className="border-mist border-t pt-3">
            <DetailRow icon={Euro} label={t('bookings.detail.total')}>
              <MoneyLine
                // Its line opens: until the rest is in, only the price, which is read and not pressed.
                money={waiting ? { ...money, state: null } : money}
                role={role}
                totalCents={booking.totalCents}
                cancelled={cancelled}
              />
            </DetailRow>
          </View>
        </View>
      </Rise>
      {/* Without it the sitter is not paid: it is not left behind a line that opens. */}
      {!waiting && money.state?.payoutBlocked ? <PayoutSetup waiting /> : null}

      {reviews && (booking.status === 'completed' || reviews.mine) ? (
        <ReviewsFold
          id={id}
          role={role}
          reviewing={reviewing}
          withForm={canReview && action !== 'review'}
        />
      ) : null}
      {dispute && !disputed ? disputeBlock : null}

      {waiting ? (
        <>
          {over ? <Skeleton className="h-16 rounded-card" /> : null}
          <Skeleton className="h-16 rounded-card" />
        </>
      ) : (
        <Fold label={t('bookings.help')}>
          {booking.choices.includes('cancelled') ? (
            <CancelSection
              booking={booking}
              onDone={async () => {
                await reload();
                // The section goes away with it: a screen reader is taken to how the booking is now.
                if (Platform.OS === 'web') now.current?.focus();
              }}
              onFailure={setFailure}
            />
          ) : null}
          {dispute ? null : disputeBlock}
          {/* Opened from here, it has gone to the top: whoever is here would not see it. */}
          {disputed && dispute.byMe ? (
            <Text accessibilityRole="alert" className="text-ink">
              {t('bookings.disputeAbove')}
            </Text>
          ) : null}
          <ReportSection id={id} />
          <BlockSection bookingId={id} name={name} />
        </Fold>
      )}
    </>
  );
}
