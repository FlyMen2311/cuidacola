import { useTranslation } from 'react-i18next';
import { ProfileForm } from '../features/profile/profile-form';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

/** Completes the profile of a new account, and edits it afterwards. */
export const generateMetadata = () => noindex('Mi perfil');

export default function Profile() {
  const { t } = useTranslation();
  return (
    <SignedIn back="/account" title={t('profile.edit')}>
      {(me, reload) => <ProfileForm me={me} reload={reload} />}
    </SignedIn>
  );
}
