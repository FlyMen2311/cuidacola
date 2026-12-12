import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { PetBadge } from '../components/illustrations/pet-badge';
import { Screen } from '../components/screen';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { TextField } from '../components/ui/text-field';
import { type Me, updateProfile, updateSitter } from '../features/profile/api';
import { profileSchema } from '../features/profile/schema';
import { SignedIn } from '../features/profile/signed-in';
import { SitterCard } from '../features/profile/sitter-card';
import { noindex } from '../features/seo/site';

/** Completes the profile of a new account, and edits it afterwards. */
export const generateMetadata = () => noindex('Mi perfil');

export default function Profile() {
  return <SignedIn>{(me) => <ProfileForm me={me} />}</SignedIn>;
}

function ProfileForm({ me }: { me: Me }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { intent } = useLocalSearchParams<{ intent?: string }>();
  const [failure, setFailure] = useState<string | null>(null);
  const isNew = !me.profile;
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: me.profile?.firstName ?? me.account.name,
      lastName: me.profile?.lastName ?? '',
      postalCode: me.profile?.postalCode ?? '',
      city: me.profile?.city ?? '',
      phone: me.profile?.phone ?? '',
      sitter: intent === 'sitter',
    },
  });

  const send = handleSubmit(async ({ sitter, phone, ...values }) => {
    const saved = await updateProfile({ ...values, phone: phone.trim() || null });
    if ('failure' in saved) return setFailure(saved.failure);
    // If this fails the profile is saved anyway, and the switch there shows it is still off.
    if (isNew && sitter) await updateSitter(true);
    router.dismissTo('/account');
  });

  return (
    <Screen
      back={isNew ? '/' : '/account'}
      art={<PetBadge kind="dog" size={72} tone="sun" />}
      title={isNew ? t('profile.welcome', { name: me.account.name }) : t('profile.edit')}
      subtitle={isNew ? t('profile.welcomeSubtitle') : undefined}
      error={failure && t(`errors.${failure}`)}
    >
      {isNew ? (
        <SitterCard title={t('sitter.title')} body={t('sitter.body')}>
          <Checkbox control={control} name="sitter" label={t('profile.sitter')} />
        </SitterCard>
      ) : null}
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
        autoComplete="postal-address-locality"
      />
      <TextField
        control={control}
        name="phone"
        label={t('profile.phone')}
        hint={t('profile.phoneHint')}
        keyboardType="phone-pad"
        autoComplete="tel"
      />
      <Button label={t('profile.save')} onPress={send} loading={formState.isSubmitting} />
    </Screen>
  );
}
