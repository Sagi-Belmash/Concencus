import type { ImageContentType, Side } from '@consensus/shared';
import { IMAGE_CONTENT_TYPES, LIMITS } from '@consensus/shared';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputKeyPressEvent,
} from 'react-native';
import { errorText } from '../../api/errors';
import { uploadImage } from '../../api/uploads';
import { ImageTooLargeError, type PickedImage } from '../../media/prepareImage';
import { useAuthState, useRequireAuth } from '../../auth';
import { ActionButton } from './ActionButton';

type Props = {
  onSubmit: (body: string, imageKey?: string) => Promise<unknown>;
  placeholder?: string;
  submitLabel?: string;
  /** Post button takes the viewer's side color. */
  side?: Side;
};

type WebKeyEvent = TextInputKeyPressEvent['nativeEvent'] & { ctrlKey?: boolean; metaKey?: boolean };

const isImageType = (t: string | undefined | null): t is ImageContentType =>
  !!t && (IMAGE_CONTENT_TYPES as readonly string[]).includes(t);

function guessType(asset: ImagePicker.ImagePickerAsset): ImageContentType | null {
  if (isImageType(asset.mimeType)) return asset.mimeType;
  const ext = asset.uri.split('?')[0]?.split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  return asset.mimeType ? null : 'image/jpeg';
}

/** Text + at most one image. Used for arguments and replies. */
export function Composer({ onSubmit, placeholder = 'Make your case…', submitLabel = 'Post', side }: Props) {
  const [body, setBody] = useState('');
  const [image, setImage] = useState<PickedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const trimmed = body.trim();
  const { signedIn } = useAuthState();
  const requireAuth = useRequireAuth();

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    const asset = res.canceled ? undefined : res.assets[0];
    if (!asset) return;
    if (!guessType(asset)) {
      setError('Images must be JPEG, PNG or WebP.');
      return;
    }
    setError(null);
    setImage({ uri: asset.uri, width: asset.width, height: asset.height });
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
    <View className="gap-2 rounded-2xl border border-border bg-bg p-3">
      <TextInput
        value={body}
        onChangeText={setBody}
        // Signed out: tapping the box goes to sign-in (and comes back here).
        onFocus={() => {
          if (!signedIn) requireAuth();
        }}
        onKeyPress={onKeyPress}
        placeholder={placeholder}
        multiline
        maxLength={LIMITS.body}
        className="min-h-20 text-base text-fg"
        style={{ writingDirection: 'auto', textAlignVertical: 'top' }}
      />
      {image && (
        <View className="flex-row items-center gap-2">
          <Image source={{ uri: image.uri }} className="h-16 w-16 rounded-lg" accessibilityLabel="Selected image" />
          <Pressable onPress={() => setImage(null)} accessibilityRole="button">
            <Text className="text-sm text-danger">Remove image</Text>
          </Pressable>
        </View>
      )}
      {error && <Text className="text-sm text-danger">{error}</Text>}
      <View className="flex-row items-center gap-3">
        {!image && (
          <Pressable onPress={() => requireAuth(() => void pickImage())} accessibilityRole="button">
            <Text className="text-sm font-semibold text-primary">Add image</Text>
          </Pressable>
        )}
        <View className="flex-1" />
        <Text className="text-xs text-muted">
          {body.length}/{LIMITS.body}
        </Text>
        <ActionButton
          label={submitLabel}
          variant={side === 'A' ? 'sideA' : side === 'B' ? 'sideB' : 'primary'}
          onPress={() => void submit()}
          disabled={!trimmed}
          loading={busy}
        />
      </View>
    </View>
  );
}
