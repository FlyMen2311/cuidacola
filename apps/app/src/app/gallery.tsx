import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { Screen } from '../components/screen';
import { ErrorState, Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { PhotoGrid, tileId } from '../features/gallery/photo-grid';
import { PhotoSheet } from '../features/gallery/photo-sheet';
import { UploadList } from '../features/gallery/upload-list';
import { useGalleryEditor } from '../features/gallery/use-gallery';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';

/** The photos of the sitter's home: add several, put them in order, describe and remove (spec 019). */
export const generateMetadata = () => noindex('Las fotos de mi casa');

export default function GalleryScreen() {
  const { t } = useTranslation();
  return (
    <SignedIn title={t('gallery.title')}>
      {(me) => (me.profile?.sitterEnabled ? <Editor /> : <Redirect href="/account" />)}
    </SignedIn>
  );
}

function Editor() {
  const { t } = useTranslation();
  // It is opened from the offer and from the account: it goes back to where it came from.
  const { from } = useLocalSearchParams<{ from?: string }>();
  const back = from === 'account' ? '/account' : '/sitter';
  const { gallery, unread, reload, failure, busy, room, uploads, ...editor } = useGalleryEditor();
  const [said, setSaid] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);

  // The photo that had the focus of the keyboard is gone: it goes to the one that took its place.
  useEffect(() => {
    if (Platform.OS !== 'web' || !focus) return;
    document.getElementById(focus)?.focus();
    setFocus(null);
  }, [focus]);

  if (!gallery) {
    return (
      <Screen account back={back} title={t('gallery.title')}>
        {unread ? <ErrorState message={t(`errors.${unread}`)} retry={reload} /> : <Loading />}
      </Screen>
    );
  }

  const { photos, max } = gallery;
  const open = photos.find((photo) => photo.id === openId);

  return (
    <Screen
      account
      back={back}
      title={t('gallery.title')}
      subtitle={t('gallery.subtitle')}
      error={failure && t([`gallery.failed.${failure}`, 'errors.unknown'])}
    >
      {photos.length > 0 ? (
        <View className="gap-2">
          <PhotoGrid photos={photos} onOpen={setOpenId} />
          <Text className="text-sm">{t('gallery.touch')}</Text>
        </View>
      ) : null}
      <Text>{t('gallery.ideas')}</Text>
      <View className="gap-2 rounded-card bg-sun-soft p-4">
        <Text className="font-semibold text-ink">{t('gallery.privacy.title')}</Text>
        <Text className="text-ink">{t('gallery.privacy.hide')}</Text>
        <Text className="text-ink">{t('gallery.privacy.pets')}</Text>
        <Text className="text-ink">{t('gallery.privacy.place')}</Text>
      </View>
      <Text accessibilityLiveRegion="polite" className="text-sm text-ink">
        {room > 0 ? t('gallery.left', { count: room }) : t('gallery.full', { max })}
      </Text>
      {room > 0 ? <Button label={t('gallery.add')} loading={busy} onPress={editor.add} /> : null}
      <UploadList
        uploads={uploads}
        busy={busy}
        onRetry={editor.canRetry ? editor.retry : undefined}
        onForget={editor.forget}
      />
      <Text accessibilityLiveRegion="polite" className="sr-only">
        {said}
      </Text>
      {open ? (
        <PhotoSheet
          key={open.id}
          photo={open}
          index={photos.indexOf(open)}
          total={photos.length}
          busy={busy}
          failure={failure}
          onClose={() => setOpenId(null)}
          onMove={(by) => {
            editor.move(open.id, by);
          }}
          onDescribe={(caption) => {
            editor
              .describe(open.id, caption)
              .then((done) => setSaid(done ? t('gallery.captionSaved') : ''));
          }}
          onRemove={() => {
            const index = photos.indexOf(open);
            const next = photos[index + 1] ?? photos[index - 1];
            editor.remove(open.id).then((done) => {
              setSaid(done ? t('gallery.removed') : '');
              if (done) setFocus(next ? tileId(next.id) : null);
            });
          }}
        />
      ) : null}
    </Screen>
  );
}
