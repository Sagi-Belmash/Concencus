import type { ImageContentType } from '@consensus/shared';
import { IMAGE_CONTENT_TYPES, LIMITS } from '@consensus/shared';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Platform, View, type TextInputKeyPressEvent } from 'react-native';
import { errorText } from '../../api/errors';
import { uploadImage } from '../../api/uploads';
import { ImageTooLargeError, type PickedImage } from '../../media/prepareImage';
import { useAuthState, useRequireAuth } from '../../auth';
import { ActButton } from '../../ui/ActButton';
import { Button } from '../../ui/Button';
import { TextArea } from '../../ui/TextArea';
import { Txt } from '../../ui/Txt';
import { focusRingStyle } from '../../ui/webStyles';

type Props = {
  onSubmit: (body: string, imageKey?: string) => Promise<unknown>;
  placeholder?: string;
  /** Read out by screen readers; distinct from the placeholder the eye sees. */
  label?: string;
  submitLabel?: string;
  /** The viewer's side, for "Posted as …" beside the button. */
  postedAs?: string;
  /** Writing area height: 66 for an argument, 60 for a reply. */
  minHeight?: number;
  /** Text in the box at birth, e.g. the "@author " a Reply button dropped in. */
  initialBody?: string;
  /** Put the caret in the box as soon as it appears, with an @mention prefill. */
  autoFocus?: boolean;
};

type WebKeyEvent = TextInputKeyPressEvent['nativeEvent'] & { ctrlKey?: boolean; metaKey?: boolean };

/** The page's own limit on how close to the character limit the counter appears. */
const COUNTER_FROM = 0.9;

const isImageType = (t: string | undefined | null): t is ImageContentType =>
  !!t && (IMAGE_CONTENT_TYPES as readonly string[]).includes(t);

/** What kind of picture was picked, before it is re-encoded. */
function guessType(asset: ImagePicker.ImagePickerAsset): ImageContentType | null {
  if (isImageType(asset.mimeType)) return asset.mimeType;
  const ext = asset.uri.split('?')[0]?.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return asset.mimeType ? null : 'image/jpeg';
}

/** Text and at most one image: an argument or a reply. */
export function Composer({ onSubmit, placeholder = 'Make the case…', label, submitLabel = 'Post', postedAs, minHeight = 66, initialBody, autoFocus }: Props) {
  const [body, setBody] = useState(initialBody ?? '');
  const [image, setImage] = useState<PickedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = body.trim();
  const { signedIn } = useAuthState();
  const requireAuth = useRequireAuth();

  const pickImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
      const asset = res.canceled ? undefined : res.assets[0];
      if (!asset) return;
      if (!guessType(asset)) {
        setError('Images must be JPEG, PNG or WebP.');
        return;
      }
      setError(null);
      setImage({ uri: asset.uri, width: asset.width, height: asset.height });
    } catch {
      // The library did not open: no permission for it, or the picker failed.
      setError('Your photos could not be opened. Check that the app may reach them, then try again.');
    }
  };

  const submit = async () => {
    if (!trimmed || busy || !requireAuth()) return;
    setBusy(true);
    setError(null);
    try {
      const imageKey = image ? await uploadImage(image) : undefined;
      await onSubmit(trimmed, imageKey);
      setBody('');
      setImage(null);
    } catch (e) {
      setError(e instanceof ImageTooLargeError ? e.message : errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const onKeyPress = (e: TextInputKeyPressEvent) => {
    if (Platform.OS !== 'web') return;
    const k = e.nativeEvent as WebKeyEvent;
    if (k.key === 'Enter' && (k.ctrlKey || k.metaKey)) {
      e.preventDefault();
      void submit();
    }
  };

  return (
    // Focused, the box wears a second hairline of the border colour.
    <View
      className={`gap-2 rounded-[14px] border bg-card p-[14px] ${focused ? 'border-border' : 'border-line'}`}
      style={focused ? focusRingStyle('var(--border)') : undefined}
    >
      <TextArea
        value={body}
        onChangeText={setBody}
        // Signed out: tapping the box goes to sign-in (and comes back here).
        onFocus={() => {
          setFocused(true);
          if (!signedIn) requireAuth();
        }}
        onBlur={() => setFocused(false)}
        onKeyPress={onKeyPress}
        placeholder={placeholder}
        accessibilityLabel={label ?? placeholder}
        maxLength={LIMITS.body}
        minHeight={minHeight}
        autoFocus={autoFocus}
      />
      {image ? (
        <View className="flex-row items-center gap-2">
          <Image source={{ uri: image.uri }} className="h-16 w-16 rounded-[10px]" accessibilityLabel="Selected image" />
          <ActButton icon="close" label="Remove image" onPress={() => setImage(null)} />
        </View>
      ) : null}
      {error ? (
        <Txt size={12} tone="danger" auto>
          {error}
        </Txt>
      ) : null}
      <View className="mt-2 flex-row flex-wrap items-center gap-2">
        {!image ? <ActButton icon="image" label="Add image" onPress={() => requireAuth(() => void pickImage())} /> : null}
        <View className="flex-1" />
        {body.length >= LIMITS.body * COUNTER_FROM ? (
          <Txt size={11} tone="ink3" className="tabular-nums">
            {body.length}/{LIMITS.body}
          </Txt>
        ) : null}
        {postedAs ? (
          <Txt size={11} tone="ink3" auto>
            Posted as {postedAs}
          </Txt>
        ) : null}
        <Button label={submitLabel} variant="solid" size="sm" className="h-[32px]" disabled={!trimmed} busy={busy} onPress={() => void submit()} />
      </View>
    </View>
  );
}
