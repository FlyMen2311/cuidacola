import { consent } from '@cuidacola/api-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { PetBadge } from '../../components/illustrations/pet-badge';
import { Screen } from '../../components/screen';
import { Button } from '../../components/ui/button';
import { Checkbox } from '../../components/ui/checkbox';
import '../profile/api';

const schema = z.object({
  isAdult: z.boolean().refine(Boolean, 'isAdult'),
  acceptTerms: z.boolean().refine(Boolean, 'acceptTerms'),
});

/**
 * What an account made with Google sees before anything else: the two statements the email form
 * asks for, since nobody has made them yet.
 */
export function ConsentStep({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation();
  const [failure, setFailure] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { isAdult: false, acceptTerms: false },
  });

  const send = handleSubmit(async (body) => {
    try {
      const { response } = await consent({ body });
      if (!response?.ok) return setFailure(response ? 'unknown' : 'offline');
    } catch {
      return setFailure('offline');
    }
    onDone();
  });

  return (
    <Screen
      art={<PetBadge kind="cat" size={72} tone="coral" />}
      title={t('consent.title')}
      subtitle={t('consent.subtitle')}
      error={failure && t(`errors.${failure}`)}
    >
      <Checkbox control={control} name="isAdult" label={t('signUp.isAdult')} />
      <Checkbox control={control} name="acceptTerms" label={t('signUp.acceptTerms')} />
      <Button label={t('consent.submit')} onPress={send} loading={formState.isSubmitting} />
    </Screen>
  );
}
