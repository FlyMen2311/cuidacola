import { useLocalSearchParams, useRouter } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import SendHorizontal from 'lucide-react-native/icons/send-horizontal';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  TextInput,
  View,
} from 'react-native';

import { PressableScale } from '../components/motion';
import { SafeArea } from '../components/ui/safe-area';
import { Text } from '../components/ui/text';
import { useBooking } from '../features/bookings/api';
import { type Message, useChat } from '../features/bookings/chat';
import { SignedIn } from '../features/profile/signed-in';
import { useThemeColor } from '../hooks/use-theme-color';

export default function ChatScreen() {
  const { booking } = useLocalSearchParams<{ booking: string }>();
  return <SignedIn>{() => <Conversation id={booking} />}</SignedIn>;
}

function Conversation({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const ink = useThemeColor('ink');
  const surface = useThemeColor('surface');
  const forest = useThemeColor('forest');
  const { state } = useBooking(id);
  const { messages, open, failure, send } = useChat(id);
  const [typed, setTyped] = useState('');
  const [sending, setSending] = useState(false);
  const list = useRef<ScrollViewInstance>(null);

  const other = state && 'data' in state ? state.data.other : null;
  const body = typed.trim();

  const submit = async () => {
    if (!body || sending) return;
    setSending(true);
    if (await send(body)) setTyped('');
    setSending(false);
  };

  return (
    <SafeArea className="flex-1 bg-cream">
      <KeyboardAvoidingView
        className="w-full max-w-md flex-1 self-center"
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
      >
        <View className="flex-row items-center gap-3 p-5 pb-2">
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => router.dismissTo({ pathname: '/bookings/[id]', params: { id } })}
            className="h-11 w-11 items-center justify-center rounded-full bg-surface shadow-sm"
          >
            <ChevronLeft size={22} color={ink} />
          </PressableScale>
          <Text variant="title" accessibilityRole="header">
            {other ? `${other.firstName} ${other.lastInitial}.` : t('chat.title')}
          </Text>
        </View>

        <ScrollView
          ref={list}
          className="flex-1"
          contentContainerClassName="grow justify-end gap-2 p-5"
          keyboardShouldPersistTaps="handled"
          // The newest message stays in sight.
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
        >
          {messages ? null : <ActivityIndicator size="large" color={forest} />}
          {messages?.length === 0 ? (
            <Text className="text-center text-sm">{t('chat.empty')}</Text>
          ) : null}
          {messages?.map((message) => (
            <Bubble key={message.id} message={message} />
          ))}
        </ScrollView>

        {failure ? (
          <Text accessibilityRole="alert" className="px-5 text-sm text-danger">
            {t(`errors.${failure}`)}
          </Text>
        ) : null}
        {open ? (
          <View className="flex-row items-end gap-2 p-4">
            <TextInput
              accessibilityLabel={t('chat.write')}
              placeholder={t('chat.write')}
              value={typed}
              onChangeText={setTyped}
              multiline
              maxLength={2000}
              className="max-h-32 min-h-13 flex-1 rounded-3xl border border-line bg-surface px-4 py-3 font-body text-base text-ink"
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
    </SafeArea>
  );
}

function Bubble({ message }: { message: Message }) {
  const time = new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(message.sentAt));

  return (
    <View
      className={`max-w-[85%] rounded-3xl px-4 py-2 ${
        message.mine ? 'self-end bg-forest' : 'self-start bg-surface shadow-sm'
      }`}
    >
      <Text className={message.mine ? 'text-surface' : 'text-ink'}>{message.body}</Text>
      <Text className={`self-end text-xs ${message.mine ? 'text-surface opacity-70' : ''}`}>
        {time}
      </Text>
    </View>
  );
}
