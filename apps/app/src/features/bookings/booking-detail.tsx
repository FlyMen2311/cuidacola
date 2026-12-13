import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Celebration } from '../../components/celebration';
import { Rise } from '../../components/motion';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { BlockSection } from '../blocks/block-section';
import { DisputeSection } from '../disputes/dispute-section';
import { photoUrl } from '../media/photo';
import { PaymentSection } from '../payments/payment-section';
import { PetPicture } from '../pets/pet-picture';
import { ReportSection } from '../reports/report-section';
import { ReviewSection } from '../reviews/review-section';
import { euros } from '../sitter/money';
import { answer, type Booking } from './api';
import { period, shownMoment } from './calendar';
import { CancelSection } from './cancel-section';
import { StatusTag } from './status';

/** What there is to see and do about a booking, on a phone page or in the desktop panel. */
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
  const [busy, setBusy] = useState<string | null>(null);
  // Bumped when a dispute is opened or answered, so that the money block reads itself again.
  const [moneyVersion, setMoneyVersion] = useState(0);
  const [justPaid, setJustPaid] = useState(false);

  const say = async (status: 'accepted' | 'declined') => {
    setBusy(status);
    const result = await answer(booking.id, status);
    setFailure('failure' in result ? result.failure : null);
    await reload();
    setBusy(null);
  };
  const may = (status: 'accepted' | 'declined' | 'cancelled') => booking.choices.includes(status);

  const next =
    booking.status === 'requested'
      ? t(booking.role === 'sitter' ? 'bookings.nextAccept' : 'bookings.nextWait')
      : null;

  // While it waits for payment, the owner has the payment first: it is the one thing left to do.
  const payFirst = booking.status === 'awaiting_payment' && booking.role === 'owner';
  const money = (
    <PaymentSection
      id={booking.id}
      role={booking.role}
      cancelled={booking.status === 'cancelled'}
      refresh={moneyVersion}
      payBy={booking.payBy}
      onChange={(status) => {
        if (status === 'held') setJustPaid(true);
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
        <View className="flex-row items-center gap-4 rounded-card bg-surface p-4 shadow-card">
          <Avatar
            size="lg"
            uri={booking.other.photo && photoUrl(booking.other.photo)}
            name={booking.other.firstName}
          />
          <View className="flex-1 gap-1">
            <Text variant="title" numberOfLines={1}>
              {`${booking.other.firstName} ${booking.other.lastInitial}.`}
            </Text>
            <Text className="text-sm">{booking.other.city}</Text>
            <StatusTag status={booking.status} />
            {booking.cancelledBy ? (
              <Text className="text-sm">{t(`bookings.cancelledBy.${booking.cancelledBy}`)}</Text>
            ) : null}
          </View>
        </View>
      </Rise>
      {sent && booking.status === 'requested' ? (
        <Celebration title={t('bookings.sentTitle')} body={t('bookings.sentBody')} />
      ) : next ? (
        <View className="rounded-control bg-sun-soft p-3">
          <Text className="text-ink">{next}</Text>
        </View>
      ) : null}
      {booking.status === 'awaiting_payment' && booking.role === 'sitter' && booking.payBy ? (
        <View className="rounded-control bg-sun-soft p-3">
          <Text className="text-ink">
            {t('bookings.payWaiting', { when: shownMoment(booking.payBy) })}
          </Text>
        </View>
      ) : null}
      {justPaid ? (
        <Celebration title={t('bookings.paidTitle')} body={t('bookings.paidBody')} />
      ) : null}
      {payFirst ? money : null}

      <Rise order={1}>
        <View className="gap-1 rounded-card bg-surface p-4 shadow-card">
          <Text variant="title">{t(`sitter.${booking.service}`)}</Text>
          <Text className="text-ink">{period(booking.from, booking.to)}</Text>
          <Text className="font-semibold text-ink">
            {t('bookings.total', { amount: euros(booking.totalCents) })}
          </Text>
          {booking.message ? <Text className="text-ink">{`“${booking.message}”`}</Text> : null}
        </View>
      </Rise>

      {booking.pets.map((pet, index) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: a stored copy that never reorders.
          key={index}
          className="flex-row gap-4 rounded-card bg-mist p-4"
        >
          <PetPicture pet={pet} />
          <View className="flex-1">
            <Text variant="title">{pet.name}</Text>
            <Text className="text-sm">
              {[t(`pets.species.${pet.species}`), pet.size && t(`pets.size.${pet.size}`)]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {pet.notes ? <Text className="text-ink">{pet.notes}</Text> : null}
          </View>
        </View>
      ))}

      {payFirst ? null : money}

      {may('accepted') ? (
        <Button
          label={t('bookings.accept')}
          loading={busy === 'accepted'}
          onPress={() => say('accepted')}
        />
      ) : null}
      {inChat ? null : (
        <Button
          variant="soft"
          label={
            booking.unread
              ? t('chat.openUnread', { count: booking.unread })
              : t('chat.open', { name: booking.other.firstName })
          }
          onPress={() => router.push({ pathname: '/chat', params: { booking: booking.id } })}
        />
      )}

      <ReviewSection id={booking.id} role={booking.role} done={booking.status === 'completed'} />

      {may('declined') ? (
        <Button
          variant="critical"
          label={t('bookings.decline')}
          loading={busy === 'declined'}
          onPress={() => say('declined')}
        />
      ) : null}
      {booking.status === 'cancelled' &&
      booking.cancelledBy === 'sitter' &&
      booking.role === 'owner' ? (
        <Button
          label={t('bookings.findAnother')}
          onPress={() =>
            router.push({
              pathname: '/search',
              params: {
                service: booking.service,
                ...(booking.pets[0] && { pet: booking.pets[0].species }),
              },
            })
          }
        />
      ) : null}
      {may('cancelled') ? (
        <CancelSection booking={booking} onDone={reload} onFailure={setFailure} />
      ) : null}
      <DisputeSection id={booking.id} onChanged={() => setMoneyVersion((now) => now + 1)} />
      <ReportSection id={booking.id} />
      <BlockSection bookingId={booking.id} name={booking.other.firstName} />
    </>
  );
}
