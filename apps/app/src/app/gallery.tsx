import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, View } from 'react-native';

import { Screen } from '../components/screen';
import { ErrorState, Loading } from '../components/states';
import { Button } from '../components/ui/button';
import { Text } from '../components/ui/text';
import { controlId, PhotoCard } from '../features/gallery/photo-card';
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
  const focus = useRef<string[]>([]);

  // Moving a card takes the focus away from its button in a browser: it goes back there, or to the
  // other one when the photo has reached an end.
  useEffect(() => {
    if (Platform.OS !== 'web' || busy || focus.current.length === 0) return;
    const ids = focus.current;
    focus.current = [];
    const enabled = ids
      .map((id) => document.getElementById(id))
      .find((one) => one && one.getAttribute('aria-disabled') !== 'true');
    enabled?.focus();
  }, [busy]);

  if (!gallery) {
    return (
      <Screen back={back} title={t('gallery.title')}>
        {unread ? <ErrorState message={t(`errors.${unread}`)} retry={reload} /> : <Loading />}
      </Screen>
    );
  }

  const { photos, max } = gallery;

  return (
    <Screen
      back={back}
      title={t('gallery.title')}
      subtitle={t('gallery.subtitle')}
      error={failure && t([`gallery.failed.${failure}`, 'errors.unknown'])}
    >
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
      {photos.map((photo, index) => (
        <PhotoCard
          key={photo.id}
          photo={photo}
          index={index}
          total={photos.length}
          busy={busy}
          onMove={(by) => {
            const [first, other] =
              by < 0 ? (['before', 'after'] as const) : (['after', 'before'] as const);
            focus.current = [controlId(first, photo.id), controlId(other, photo.id)];
            const place = t('gallery.moved', { n: index + 1 + by, total: photos.length });
            editor.move(photo.id, by).then((done) => setSaid(done ? place : ''));
          }}
          onDescribe={(caption) => {
            editor
              .describe(photo.id, caption)
              .then((done) => setSaid(done ? t('gallery.captionSaved') : ''));
          }}
          onRemove={() => {
            const next = photos[index + 1] ?? photos[index - 1];
            focus.current = next ? [controlId('remove', next.id)] : [];
            editor.remove(photo.id).then((done) => setSaid(done ? t('gallery.removed') : ''));
          }}
        />
      ))}
    </Screen>
  );
}
