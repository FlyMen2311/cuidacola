import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import Download from 'lucide-react-native/icons/download';
import Trash2 from 'lucide-react-native/icons/trash-2';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { FormErrors } from '../components/ui/form-errors';
import { Question, useAsked } from '../components/ui/question';
import { Text } from '../components/ui/text';
import { TextField } from '../components/ui/text-field';
import { authClient } from '../features/auth/client';
import { errorKey } from '../features/auth/errors';
import { signInSchema } from '../features/auth/schemas';
import { eraseAccount, fetchMyData } from '../features/profile/api';
import { download } from '../features/profile/download';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { useThemeColor } from '../hooks/use-theme-color';

export const generateMetadata = () => noindex('Mis datos');

export default function Data() {
  const { t } = useTranslation();
  return (
    <SignedIn back="/account" title={t('data.title')}>
      {(me) => <MyData email={me.account.email} />}
    </SignedIn>
  );
}

function MyData({ email }: { email: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const [failure, setFailure] = useState<string | null>(null);
  const [notSaved, setNotSaved] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { question, back } = useAsked(confirming);
  const forest = useThemeColor('forest');
  const danger = useThemeColor('danger');
  const { control, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(signInSchema.pick({ password: true })),
    defaultValues: { password: '' },
  });

  const save = async () => {
    setDownloading(true);
    const result = await fetchMyData();
    if ('failure' in result) setNotSaved(result.failure);
    else {
      setNotSaved(null);
      await download('cuidacola-mis-datos.json', JSON.stringify(result.data, null, 2));
    }
    setDownloading(false);
  };

  // Signing in again proves it is really them; the server only deletes right after that.
  const erase = handleSubmit(async ({ password }) => {
    try {
      const { error } = await authClient.signIn.email({ email, password });
      if (error) return setFailure(errorKey(error));
    } catch {
      return setFailure('offline');
    }
    const result = await eraseAccount();
    if (result !== 'done') return setFailure(result);
    // Leave first: signing out here would bounce this screen to the sign-in one.
    router.replace('/goodbye');
  });

  return (
    <Screen
      account
      columns={2}
      back="/account"
      title={t('data.title')}
      subtitle={t('data.subtitle')}
    >
      {/* On a desktop the two cards are as tall as each other; their buttons stay at their foot. */}
      <View className="gap-3 rounded-card bg-surface p-4 shadow-card lg:justify-between lg:p-6">
        <View className="gap-3">
          <Mark tone="bg-forest-soft">
            <Download size={22} color={forest} />
          </Mark>
          <Text>{t('data.downloadHint')}</Text>
          {/* What is in it, from what the export holds: so the card says more than its button. */}
          <View className="hidden flex-row flex-wrap gap-2 lg:flex">
            {(['profile', 'pets', 'bookings', 'reviews'] as const).map((part) => (
              <View key={part} className="rounded-full bg-cream px-3 py-1">
                <Text className="text-ink text-sm">{t(`data.holds.${part}`)}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className="gap-2">
          <FormErrors failure={notSaved} />
          <Button label={t('data.download')} onPress={save} loading={downloading} />
        </View>
      </View>

      <View className="gap-3 rounded-card bg-surface p-4 shadow-card lg:p-6">
        <Mark tone="bg-coral-soft">
          <Trash2 size={22} color={danger} />
        </Mark>
        <Text>{t('data.deleteHint')}</Text>
        <Text className="text-sm">{t('data.kept')}</Text>
        {confirming ? (
          <Question ref={question} label={`${t('data.deleteHint')} ${t('data.confirm')}`}>
            <TextField
              control={control}
              name="password"
              label={t('fields.password')}
              hint={t('data.confirm')}
              secureTextEntry
              autoComplete="current-password"
              onSubmitEditing={() => erase()}
            />
            <FormErrors failure={failure} />
            <Button
              variant="danger"
              label={t('data.confirmDelete')}
              onPress={erase}
              loading={formState.isSubmitting}
            />
            <Button
              variant="ghost"
              label={t('data.cancel')}
              onPress={() => {
                reset();
                setFailure(null);
                setConfirming(false);
              }}
            />
          </Question>
        ) : (
          <View className="lg:mt-auto">
            <Button
              ref={back}
              variant="critical"
              label={t('data.delete')}
              onPress={() => setConfirming(true)}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

/** What a card is about, drawn: downloading and deleting are told apart before reading. */
function Mark({ tone, children }: { tone: string; children: ReactNode }) {
  return (
    <View
      testID="card-mark"
      className={`h-12 w-12 items-center justify-center rounded-full ${tone}`}
    >
      {children}
    </View>
  );
}
