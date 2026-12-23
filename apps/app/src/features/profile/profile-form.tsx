import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import FileText from 'lucide-react-native/icons/file-text';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';
import { PetBadge } from '../../components/illustrations/pet-badge';
import { useSaved } from '../../components/saved-notice';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { ChipGroup } from '../../components/ui/chip-group';
import { FormErrors } from '../../components/ui/form-errors';
import { Row } from '../../components/ui/row';
import { Text } from '../../components/ui/text';
import { TextField } from '../../components/ui/text-field';
import { useDesktop } from '../../hooks/use-desktop';
import { SignOutRows } from '../account/sign-out';
import { nextPath } from '../auth/next';
import { type Me, updateProfile, updateSitter } from './api';
import { MyPhoto } from './my-photo';
import { profileSchema } from './schema';

/** Completes the profile of a new account, and edits it afterwards. */
export function ProfileForm({ me, reload }: { me: Me; reload: () => void }) {
  const desktop = useDesktop();
  const { t } = useTranslation();
  const router = useRouter();
  const said = useSaved();
  const { intent, next } = useLocalSearchParams<{ intent?: string; next?: string }>();
  const [failure, setFailure] = useState<string | null>(null);
  const isNew = !me.profile;
  const { control, handleSubmit, formState, setError } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: me.profile?.firstName ?? me.account.name,
      lastName: me.profile?.lastName ?? '',
      postalCode: me.profile?.postalCode ?? '',
      city: me.profile?.city ?? '',
      phone: me.profile?.phone ?? '',
      role: (intent === 'sitter' ? 'sitter' : 'search') as 'search' | 'sitter' | 'both',
    },
  });

  const send = handleSubmit(async ({ role, phone, ...values }) => {
    const saved = await updateProfile({ ...values, phone: phone.trim() || null });
    if ('failure' in saved) {
      const noSuchCode = saved.detail === 'UNKNOWN_POSTAL_CODE';
      setFailure(noSuchCode ? null : saved.failure);
      if (noSuchCode)
        setError('postalCode', { message: 'unknownPostalCode' }, { shouldFocus: true });
      return;
    }
    said();
    // If this fails the profile is saved anyway, and the switch there shows it is still off.
    if (isNew && role !== 'search') await updateSitter(true);
    // A new account goes on to where it was going, such as a booking (spec 036).
    const goingTo = nextPath(next, '/account');
    if (isNew && goingTo !== '/account') return router.replace(goingTo);
    router.dismissTo('/account');
    // Someone who came to care has the offer to fill in next.
    if (isNew && role === 'sitter') router.push('/sitter');
  });

  // How others see you: beside the form on a desktop (spec 024, D6), above it on a phone.
  const photo =
    !isNew && me.preview ? (
      <MyPhoto photo={me.photo} preview={me.preview} reload={reload} beside={desktop} />
    ) : null;

  const fields = {
    who: (
      <>
        <TextField
          control={control}
          name="firstName"
          label={t('profile.firstName')}
          autoComplete="given-name"
        />
        <TextField
          control={control}
          name="lastName"
          label={t('profile.lastName')}
          hint={t('profile.lastNameHint')}
          autoComplete="family-name"
        />
      </>
    ),
    where: (
      <>
        <TextField
          control={control}
          name="postalCode"
          label={t('profile.postalCode')}
          keyboardType="number-pad"
          autoComplete="postal-code"
          maxLength={5}
        />
        <TextField
          control={control}
          name="city"
          label={t('profile.city')}
          // The town has one name in browsers and another on Android.
          {...(Platform.OS === 'web'
            ? { autoComplete: 'address-level2' as 'off' }
            : { autoComplete: 'postal-address-locality' })}
        />
      </>
    ),
    contact: (
      <TextField
        control={control}
        name="phone"
        label={t('profile.phone')}
        hint={t('profile.phoneHint')}
        keyboardType="phone-pad"
        autoComplete="tel"
      />
    ),
  };

  return (
    <Screen
      account={!isNew}
      side={desktop ? photo : undefined}
      back={isNew ? '/' : '/account'}
      art={<PetBadge kind="dog" size={72} tone="sun" />}
      title={isNew ? t('profile.welcome', { name: me.account.name }) : t('profile.edit')}
      subtitle={isNew ? t('profile.welcomeSubtitle') : undefined}
    >
      {isNew ? (
        <ChipGroup
          control={control}
          name="role"
          label={t('profile.role.label')}
          single
          options={(['search', 'sitter', 'both'] as const).map((value) => ({
            value,
            label: t(`profile.role.${value}`),
          }))}
        />
      ) : desktop ? null : (
        photo
      )}
      {isNew ? (
        <>
          {fields.who}
          {fields.where}
          {fields.contact}
          <FormErrors errors={formState.errors} failure={failure} />
          <Button label={t('profile.save')} onPress={send} loading={formState.isSubmitting} />
          {/* A new account always lands here: without these there is no way out of it (spec 039). */}
          <View
            className="gap-4 pt-4"
            // While it is saved: the form moves on by itself, and would bring them back from there.
            pointerEvents={formState.isSubmitting ? 'none' : 'auto'}
          >
            <Text className="text-sm">{t('profile.signedInAs', { email: me.account.email })}</Text>
            <SignOutRows>
              <Row icon={FileText} label={t('account.data')} href="/data" />
            </SignOutRows>
          </View>
        </>
      ) : (
        // Editing: a card in parts, as the form of a pet (spec 026), on a phone and on a desktop.
        <View className="gap-6 rounded-card bg-surface p-6 shadow-card">
          <Part title={t('profile.partWho')}>{fields.who}</Part>
          <View className="h-px bg-mist" />
          <Part title={t('profile.partWhere')}>{fields.where}</Part>
          <View className="h-px bg-mist" />
          <Part title={t('profile.partContact')}>{fields.contact}</Part>
          <FormErrors errors={formState.errors} failure={failure} />
          <View className="flex-row justify-end">
            <Button label={t('profile.save')} onPress={send} loading={formState.isSubmitting} />
          </View>
        </View>
      )}
    </Screen>
  );
}

/** One part of the profile, with its title. */
function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-4">
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}
