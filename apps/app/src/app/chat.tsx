import { useLocalSearchParams, useRouter } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FadeAway, PressableScale, Rise } from '../components/motion';
import { Loading } from '../components/states';
import { Avatar } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { SafeArea } from '../components/ui/safe-area';
import { Text } from '../components/ui/text';
import { useBooking } from '../features/bookings/api';
import { BookingDetail } from '../features/bookings/booking-detail';
import { period } from '../features/bookings/calendar';
import { type Message, useChat } from '../features/bookings/chat';
import { photoUrl } from '../features/media/photo';
import { useBookingPayment } from '../features/payments/api';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { euros } from '../features/sitter/money';
import { useDesktop } from '../hooks/use-desktop';
import { useThemeColor } from '../hooks/use-theme-color';

export const generateMetadata = () => noindex('Conversación');

/** First messages to tap, by who writes: they go to the box, to change or send (spec 025, D5). */
const STARTERS = {
  owner: ['days', 'pet', 'meet'],
  sitter: ['thanks', 'pet', 'meet'],
} as const;

export default function ChatScreen() {
  const { t } = useTranslation();
  const { booking } = useLocalSearchParams<{ booking: string }>();
  return (
    <SignedIn
      back={{ pathname: '/bookings/[id]', params: { id: booking } }}
      title={t('chat.title')}
    >
      {() => <Conversation id={booking} />}
    </SignedIn>
  );
}

function Conversation({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const ink = useThemeColor('ink');
  const surface = useThemeColor('surface');
  const forest = useThemeColor('forest');
  const { state, reload } = useBooking(id);
  const desktop = useDesktop();
  // The screen measures itself from below the status bar, the keyboard from the top of the glass.
  const top = useSafeAreaInsets().top;
  const { messages, open, failure, send } = useChat(id);
  const { state: payment } = useBookingPayment(id);
  const [typed, setTyped] = useState('');
  const [sending, setSending] = useState(false);
  // What was there on opening is simply there; only what arrives after rises into place (spec 027).
  const there = useRef<Set<Message['id']> | null>(null);
  if (messages && !there.current) there.current = new Set(messages.map((message) => message.id));
  const list = useRef<ScrollViewInstance>(null);
  const box = useRef<TextInputInstance>(null);

  const booking = state && 'data' in state ? state.data : null;
  const other = booking?.other ?? null;
  const body = typed.trim();

  const submit = async () => {
    if (!body || sending) return;
    setSending(true);
    if (await send(body)) setTyped('');
    setSending(false);
  };

  return (
    <SafeArea className="flex-1 bg-cream">
      {/* On a desktop the conversation has the whole booking beside it. */}
      <View className="w-full flex-1 self-center lg:max-w-page lg:flex-row lg:gap-6 lg:px-8">
        <KeyboardAvoidingView
          className="w-full max-w-md flex-1 self-center lg:max-w-none lg:self-auto"
          behavior={Platform.OS === 'web' ? undefined : 'padding'}
          keyboardVerticalOffset={top}
        >
          <View className="gap-3 bg-surface px-5 pt-3 pb-3 shadow-card lg:mt-6 lg:rounded-card">
            <View className="flex-row items-center gap-3">
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('common.back')}
                onPress={() => router.dismissTo({ pathname: '/bookings/[id]', params: { id } })}
                className="h-12 w-12 items-center justify-center rounded-full bg-mist"
              >
                <ChevronLeft size={22} color={ink} />
              </PressableScale>
              {other ? (
                <Avatar
                  size="md"
                  uri={other.photo && photoUrl(other.photo)}
                  name={other.firstName}
                />
              ) : null}
              <View className="flex-1">
                <Text variant="title" accessibilityRole="header" numberOfLines={1} aria-level={1}>
                  {other ? `${other.firstName} ${other.lastInitial}.` : t('chat.title')}
                </Text>
                {other ? <Text className="text-sm">{other.city}</Text> : null}
              </View>
            </View>
            {/* Named by what it shows (service, dates, total), which is what a voice command would say. */}
            {booking && !desktop ? (
              // The summary opens the booking; «Pagar» goes beside it, not inside: a button in a button cannot be
              // reached on its own.
              <View className="gap-2 rounded-card bg-mist p-3">
                <PressableScale
                  accessibilityRole="button"
                  onPress={() => router.dismissTo({ pathname: '/bookings/[id]', params: { id } })}
                  className="gap-2"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="font-semibold text-ink" numberOfLines={1}>
                      {`${t(`sitter.${booking.service}`)} · ${period(booking.from, booking.to)}`}
                    </Text>
                    <Text className="font-heading text-ink">{euros(booking.totalCents)}</Text>
                  </View>
                  <Badge
                    tone={booking.status === 'accepted' ? 'forest' : 'sun'}
                    label={t(`bookings.status.${booking.status}`)}
                  />
                </PressableScale>
                {booking.role === 'owner' && payment?.canPay ? (
                  <Button
                    label={t('chat.pay', { amount: euros(booking.totalCents) })}
                    onPress={() => router.dismissTo({ pathname: '/bookings/[id]', params: { id } })}
                  />
                ) : null}
              </View>
            ) : null}
          </View>

          <ScrollView
            ref={list}
            className="flex-1"
            contentContainerClassName="grow justify-end gap-2 p-5 lg:px-0"
            keyboardShouldPersistTaps="handled"
            // The newest message stays in sight.
            onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          >
            {messages || failure ? null : <Loading rows={3} />}
            {booking?.role === 'sitter' && booking.status === 'awaiting_payment' ? (
              <View className="self-center rounded-card bg-sun-soft px-4 py-2">
                <Text className="text-center text-sm font-semibold text-ink">
                  {t('chat.payWaiting')}
                </Text>
              </View>
            ) : null}
            {messages?.length === 0 ? (
              <View className="items-center gap-2 pb-2">
                {other ? (
                  <Avatar
                    size="lg"
                    uri={other.photo && photoUrl(other.photo)}
                    name={other.firstName}
                  />
                ) : null}
                <Text variant="title" className="text-center">
                  {other ? t('chat.hello', { name: other.firstName }) : t('chat.title')}
                </Text>
                <Text className="text-center text-sm">{t('chat.empty')}</Text>
                {open && booking && !typed ? (
                  <FadeAway className="mt-2 items-center gap-2">
                    {STARTERS[booking.role].map((key) => {
                      const text = t(`chat.starters.${booking.role}.${key}`);
                      return (
                        <PressableScale
                          key={key}
                          testID="starter"
                          accessibilityRole="button"
                          onPress={() => {
                            setTyped(text);
                            box.current?.focus();
                          }}
                          className="min-h-12 justify-center rounded-full border border-line bg-surface px-5 hover:bg-forest-soft"
                        >
                          <Text className="text-center font-semibold text-ink">{text}</Text>
                        </PressableScale>
                      );
                    })}
                  </FadeAway>
                ) : null}
              </View>
            ) : null}
            {/* Kept in sight with or without messages: paying outside leaves the booking unprotected. */}
            <View
              testID="chat-safe"
              className="flex-row items-start gap-3 rounded-card bg-forest-soft p-4"
            >
              <ShieldCheck size={20} color={forest} />
              <Text className="flex-1 text-ink text-sm">{t('chat.safe')}</Text>
            </View>
            {messages?.map((message) =>
              there.current?.has(message.id) ? (
                <Bubble key={message.id} message={message} />
              ) : (
                <Rise key={message.id}>
                  <Bubble message={message} />
                </Rise>
              ),
            )}
          </ScrollView>

          {failure ? (
            <Text accessibilityRole="alert" className="px-5 text-sm text-danger lg:px-0">
              {t(`errors.${failure}`)}
            </Text>
          ) : null}
          {open ? (
            <View className="flex-row items-end gap-2 p-4 lg:px-0 lg:pb-6">
              <TextInput
                ref={box}
                accessibilityLabel={t('chat.write')}
                placeholder={t('chat.write')}
                value={typed}
                onChangeText={setTyped}
                multiline
                maxLength={2000}
                // On a keyboard, Enter sends and Shift+Enter makes a new line.
                onKeyPress={(event) => {
                  const key = event.nativeEvent as unknown as { key: string; shiftKey?: boolean };
                  if (Platform.OS === 'web' && key.key === 'Enter' && !key.shiftKey) {
                    event.preventDefault();
                    submit();
                  }
                }}
                className="max-h-32 min-h-13 flex-1 resize-none rounded-card bg-surface px-4 py-3 font-body text-base text-ink shadow-card"
              />
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('chat.send')}
                accessibilityState={{ disabled: !body || sending, busy: sending }}
                disabled={!body || sending}
                onPress={submit}
                className={`h-13 w-13 items-center justify-center rounded-full bg-forest ${body ? '' : 'opacity-40'}`}
              >
                <SendHorizontal size={22} color={surface} />
              </PressableScale>
            </View>
          ) : (
            <Text className="p-5 text-center text-sm">{t('chat.closed')}</Text>
          )}
        </KeyboardAvoidingView>
        {desktop && booking ? (
          <View className="w-[400px] shrink-0">
            <ScrollView contentContainerClassName="gap-4 py-6">
              <BookingDetail inChat booking={booking} reload={reload} />
            </ScrollView>
          </View>
        ) : null}
      </View>
    </SafeArea>
  );
}

// Built once: a formatter is costly to create and every message needs one.
const sentAtFormat = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

function Bubble({ message }: { message: Message }) {
  const time = sentAtFormat.format(new Date(message.sentAt));

  return (
    <View
      className={`max-w-[85%] rounded-card px-4 py-2 ${
        message.mine
          ? 'self-end rounded-br-md bg-forest'
          : 'self-start rounded-bl-md bg-surface shadow-card'
      }`}
    >
      <Text className={message.mine ? 'text-surface' : 'text-ink'}>{message.body}</Text>
      <Text className={`self-end text-sm ${message.mine ? 'text-sun-light' : ''}`}>{time}</Text>
    </View>
  );
}
