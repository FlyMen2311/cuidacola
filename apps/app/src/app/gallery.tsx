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
import { PhotoSlots } from '../features/gallery/photo-slots';
import { UploadList } from '../features/gallery/upload-list';
import { useGalleryEditor } from '../features/gallery/use-gallery';
import { SignedIn } from '../features/profile/signed-in';
import { noindex } from '../features/seo/site';
import { useDesktop } from '../hooks/use-desktop';

/** The photos of the sitter's home: add several, put them in order, describe and remove (spec 019). */
export const generateMetadata = () => noindex('Las fotos de mi casa');

export default function GalleryScreen() {
  const { t } = useTranslation();
  const back = useBack();
  return (
    <SignedIn back={back} title={t('gallery.title')}>
      {(me) => (me.profile?.sitterEnabled ? <Editor /> : <Redirect href="/account" />)}
    </SignedIn>
  );
}

/** It is opened from the offer and from the account: it goes back to where it came from. */
function useBack() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  return from === 'account' ? '/account' : '/sitter';
}

function Editor() {
  const { t } = useTranslation();
  const back = useBack();
  const { gallery, unread, reload, failure, busy, room, uploads, ...editor } = useGalleryEditor();
  const [said, setSaid] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const desktop = useDesktop();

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
  const left = (
    <Text accessibilityLiveRegion="polite" className="text-sm text-ink">
      {room > 0 ? t('gallery.left', { count: room }) : t('gallery.full', { max })}
    </Text>
  );
  const rules = (
    <View className="gap-2 rounded-card bg-sun-soft p-4">
      <Text className="font-semibold text-ink">{t('gallery.privacy.title')}</Text>
      <Text className="text-ink">{t('gallery.privacy.hide')}</Text>
      <Text className="text-ink">{t('gallery.privacy.pets')}</Text>
      <Text className="text-ink">{t('gallery.privacy.place')}</Text>
    </View>
  );

  return (
    <Screen
      account
      back={back}
      title={t('gallery.title')}
      subtitle={t('gallery.subtitle')}
      error={failure && t([`gallery.failed.${failure}`, 'errors.unknown'])}
      // On a desktop the rules go beside the places for photos (spec 024, D11).
      side={
        desktop ? (
          <View className="gap-4">
            <View className="gap-2 rounded-card bg-surface p-5 shadow-card">
              <Text className="font-semibold text-ink">{t('gallery.ideasTitle')}</Text>
              <Text>{t('gallery.ideas')}</Text>
            </View>
            {rules}
          </View>
        ) : undefined
      }
    >
      {desktop ? (
        <View className="gap-3">
          {left}
          <PhotoSlots photos={photos} max={max} busy={busy} onAdd={editor.add} onOpen={setOpenId} />
          {photos.length > 0 ? <Text className="text-sm">{t('gallery.touch')}</Text> : null}
        </View>
      ) : (
        <>
          {photos.length > 0 ? (
            <View className="gap-2">
              <PhotoGrid photos={photos} onOpen={setOpenId} />
              <Text className="text-sm">{t('gallery.touch')}</Text>
            </View>
          ) : null}
          <Text>{t('gallery.ideas')}</Text>
          {rules}
          {left}
          {room > 0 ? (
            <Button label={t('gallery.add')} loading={busy} onPress={editor.add} />
          ) : null}
        </>
      )}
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
