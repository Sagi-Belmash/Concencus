import { MAX_TAGS_PER_DEBATE } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { TagChip } from '../../components/TagChip';
import { useTags } from '../../hooks/useTags';
import { addTags, parseTag, splitTagInput, tagPrefix } from '../../lib/hashtag';

type Props = { value: string[]; onChange: (tags: string[]) => void; error?: string };

/** Free hashtags: type `#word`, then Enter / space / comma adds a chip. Suggests existing tags. */
export function TagInput({ value, onChange, error }: Props) {
  const [text, setText] = useState('');
  const [inputError, setInputError] = useState<string>();
  const full = value.length >= MAX_TAGS_PER_DEBATE;
  const prefix = tagPrefix(text);
  const tags = useTags(prefix, !full);
  const suggestions = (tags.data ?? []).filter((t) => !value.includes(t.name)).slice(0, 6);
  const typed = prefix ? parseTag(prefix) : undefined;
  const offerNew = typed?.tag !== undefined && !value.includes(typed.tag) && !suggestions.some((s) => s.name === typed.tag);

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
    <View className="gap-1.5">
      <Text className="text-sm font-semibold text-fg">Hashtags (optional)</Text>
      <View className={`flex-row flex-wrap items-center gap-2 rounded-xl border bg-bg px-3 py-2 ${shownError ? 'border-danger' : 'border-border'}`}>
        {value.map((t) => (
          <TagChip key={t} tag={t} size="md" onRemove={() => remove(t)} />
        ))}
        {full ? null : (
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
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Add hashtag"
            className="min-w-24 flex-1 py-0.5 text-base text-fg"
            style={{ writingDirection: 'auto' }}
          />
        )}
      </View>
      {full ? null : (
        <View className="flex-row flex-wrap gap-2">
          {offerNew ? (
            <Pressable
              onPress={() => commit([prefix], '')}
              accessibilityRole="button"
              className="rounded-full border border-primary bg-bg px-3 py-1"
            >
              <Text className="text-sm font-medium text-primary" style={{ writingDirection: 'auto' }}>
                + #{typed.tag} (new)
              </Text>
            </Pressable>
          ) : null}
          {suggestions.map((s) => (
            <Pressable
              key={s.name}
              onPress={() => commit([s.name], '')}
              accessibilityRole="button"
              className="rounded-full border border-border bg-bg px-3 py-1"
            >
              <Text className="text-sm text-fg" style={{ writingDirection: 'auto' }}>
                <Text className="font-medium text-primary">#{s.name}</Text>
                <Text className="text-muted"> · {s.debateCount}</Text>
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Text className={`text-xs ${shownError ? 'text-danger' : 'text-muted'}`}>
        {shownError ?? `Up to ${MAX_TAGS_PER_DEBATE}. Press space, comma or Enter to add one.`}
      </Text>
    </View>
  );
}
