import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Celebration } from '../../components/celebration';
import { Rise } from '../../components/motion';
import { Page } from '../../components/page';
import { Screen } from '../../components/screen';
import { Loading } from '../../components/states';
import { Avatar } from '../../components/ui/avatar';
import { Button } from '../../components/ui/button';
import { Text } from '../../components/ui/text';
import { answer, type Booking, useBooking } from '../../features/bookings/api';
import { period } from '../../features/bookings/calendar';
import { StatusTag } from '../../features/bookings/status';
import { photoUrl } from '../../features/media/photo';
import { PaymentSection } from '../../features/payments/payment-section';
import { PetPicture } from '../../features/pets/pet-picture';
import { SignedIn } from '../../features/profile/signed-in';
import { ReportSection } from '../../features/reports/report-section';
import { ReviewSection } from '../../features/reviews/review-section';
import { euros } from '../../features/sitter/money';

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <SignedIn>{() => <Load id={id} />}</SignedIn>;
}

function Load({ id }: { id: string }) {
  const { t } = useTranslation();
  const { state, reload } = useBooking(id);

  if (state && 'data' in state) return <Detail booking={state.data} reload={reload} />;
  return (
    <Screen
      back="/bookings"
      title={t('bookings.one')}
      error={state && 'failure' in state ? t(`errors.${state.failure}`) : null}
    >
      {state ? null : <Loading />}
    </Screen>
  );
}

function Detail({ booking, reload }: { booking: Booking; reload: () => Promise<void> }) {
  const { sent } = useLocalSearchParams<{ sent?: string }>();
  const { t } = useTranslation();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  const say = async (status: 'accepted' | 'declined' | 'cancelled') => {
    setBusy(status);
    const result = await answer(booking.id, status);
    setFailure('failure' in result ? result.failure : null);
    setConfirming(false);
    await reload();
    setBusy(null);
  };
  const may = (status: 'accepted' | 'declined' | 'cancelled') => booking.choices.includes(status);

  const next =
    booking.status === 'requested'
      ? t(booking.role === 'sitter' ? 'bookings.nextAccept' : 'bookings.nextWait')
      : null;

  return (
    <Page back="/bookings" title={t('bookings.one')} error={failure && t(`errors.${failure}`)}>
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

      <PaymentSection id={booking.id} role={booking.role} />

      {may('accepted') ? (
        <Button
          label={t('bookings.accept')}
          loading={busy === 'accepted'}
          onPress={() => say('accepted')}
        />
      ) : null}
      <Button
        variant="soft"
        label={
          booking.unread
            ? t('chat.openUnread', { count: booking.unread })
            : t('chat.open', { name: booking.other.firstName })
        }
        onPress={() => router.push({ pathname: '/chat', params: { booking: booking.id } })}
      />

      <ReviewSection id={booking.id} role={booking.role} done={booking.status === 'completed'} />

      {may('declined') ? (
        <Button
          variant="ghost"
          label={t('bookings.decline')}
          loading={busy === 'declined'}
          onPress={() => say('declined')}
        />
      ) : null}
      {may('cancelled') && !confirming ? (
        <Button variant="ghost" label={t('bookings.cancel')} onPress={() => setConfirming(true)} />
      ) : null}
      {may('cancelled') && confirming ? (
        <View className="gap-2">
          <Button
            variant="danger"
            label={t('bookings.confirmCancel')}
            loading={busy === 'cancelled'}
            onPress={() => say('cancelled')}
          />
          <Button variant="ghost" label={t('bookings.keep')} onPress={() => setConfirming(false)} />
        </View>
      ) : null}
      <ReportSection id={booking.id} />
    </Page>
  );
}
