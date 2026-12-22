import { MAX_TAGS_PER_DEBATE } from '@consensus/shared';
import { useUnstableNativeVariable } from 'nativewind';
import { useState } from 'react';
import { Platform, Pressable, TextInput, View } from 'react-native';
import { TagChip } from '../../components/TagChip';
import { useTags } from '../../hooks/useTags';
import { addTags, hashtag, parseTag, splitTagInput, tagPrefix } from '../../lib/hashtag';
import { Txt } from '../../ui/Txt';

type Props = { value: string[]; onChange: (tags: string[]) => void; error?: string; disabled?: boolean };

/** Free hashtags: type `#word`, then Enter / space / comma adds a chip. Suggests existing tags. */
export function TagInput({ value, onChange, error, disabled = false }: Props) {
  const [text, setText] = useState('');
  const [inputError, setInputError] = useState<string>();
  const [focused, setFocused] = useState(false);
  const full = value.length >= MAX_TAGS_PER_DEBATE;
  const prefix = tagPrefix(text);
  const tags = useTags(prefix, !full);
  const suggestions = (tags.data ?? []).filter((t) => !value.includes(t.name)).slice(0, 6);
  const typed = prefix ? parseTag(prefix) : undefined;
  const offerNew = typed?.tag !== undefined && !value.includes(typed.tag) && !suggestions.some((s) => s.name === typed.tag);

  // The placeholder colour is a plain prop, not a style, so it cannot hold a
  // variable on native: read the token's value instead.
  const nativeText3 = useUnstableNativeVariable('--text3');
  const placeholderColor = Platform.OS === 'web' ? 'var(--text3)' : nativeText3;

  const commit = (raws: string[], rest: string) => {
    const r = addTags(value, raws);
    if (r.tags.length !== value.length) onChange(r.tags);
    setInputError(r.error);
    setText(r.failed ?? rest);
  };

  const onChangeText = (t: string) => {
    setInputError(undefined);
    const { done, rest } = splitTagInput(t);
    if (done.length) commit(done, rest);
    else setText(t && !t.startsWith('#') ? `#${t}` : t);
  };

  const remove = (tag: string) => {
    onChange(value.filter((t) => t !== tag));
    setInputError(undefined);
  };

  const shownError = inputError ?? error;

  return (
    <View className="gap-[6px]">
      <Txt size={13} weight="medium" tone="ink">
        Hashtags (optional)
      </Txt>
      <View
        className={`min-h-[40px] flex-row flex-wrap items-center gap-[6px] rounded-[10px] border bg-card px-3 py-[6px] ${
          shownError ? 'border-danger' : focused ? 'border-sideA' : 'border-border'
        }`}
      >
        {value.map((t) => (
          <TagChip key={t} tag={t} size="md" onRemove={() => remove(t)} />
        ))}
        {full || disabled ? null : (
          <TextInput
            value={text}
            onChangeText={onChangeText}
            onSubmitEditing={() => {
              if (prefix) commit([text], '');
            }}
            onKeyPress={(e) => {
              if (e.nativeEvent.key === 'Backspace' && text === '' && value.length) remove(value[value.length - 1]!);
            }}
            submitBehavior="submit"
            placeholder={value.length ? 'Add another' : '#pizza #citylife'}
            placeholderTextColor={placeholderColor}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Add hashtag"
            className="min-w-[96px] flex-1 p-0 font-sans text-14 text-ink"
            style={{ writingDirection: 'auto', height: 28 }}
          />
        )}
      </View>
      {full || disabled ? null : (
        <View className="flex-row flex-wrap gap-[6px]">
          {offerNew ? (
            <Pressable
              onPress={() => commit([prefix], '')}
              accessibilityRole="button"
              className="h-[30px] flex-row items-center rounded-[9px] border border-sideA bg-transparent px-[10px]"
            >
              <Txt size={12} weight="medium" tone="sideA" auto>
                + {hashtag(typed.tag)} (new)
              </Txt>
            </Pressable>
          ) : null}
          {suggestions.map((s) => (
            <Pressable
              key={s.name}
              onPress={() => commit([s.name], '')}
              accessibilityRole="button"
              className="h-[30px] flex-row items-center rounded-[9px] border border-border bg-transparent px-[10px]"
            >
              <Txt size={12} weight="medium" tone="ink2" auto>
                {hashtag(s.name)}
                <Txt size={12} weight="normal" tone="ink3">
                  {' '}
                  · {s.debateCount}
                </Txt>
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
      <Txt size={11} tone={shownError ? 'danger' : 'ink3'} auto className="leading-4">
        {shownError ?? `Up to ${MAX_TAGS_PER_DEBATE}. Press space, comma or Enter to add one.`}
      </Txt>
    </View>
  );
}
