import type { Category } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { hashtag, matchCategories } from '../../lib/hashtag';
import { Field } from '../../ui/Field';
import { Txt } from '../../ui/Txt';

type Props = { categories: Category[]; value: number | undefined; onChange: (id: number) => void; error?: string };

/** "Discussion": which topic a debate belongs to. Pick from the list, or type to find one. */
export function HashtagPicker({ categories, value, onChange, error }: Props) {
  const [query, setQuery] = useState('');
  const selected = categories.find((c) => c.id === value);
  const matches = matchCategories(query, categories).filter((c) => c.id !== value);
  const choose = (c: Category) => {
    onChange(c.id);
    setQuery('');
  };

  return (
    <View>
      <Txt size={13} weight="medium" tone="ink" className="mb-1.5">
        Discussion
      </Txt>
      <View className="flex-row flex-wrap gap-1.5">
        {selected ? (
          <Pressable
            onPress={() => onChange(0)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${hashtag(selected.name)}`}
            className="h-[30px] flex-row items-center gap-[6px] rounded-[9px] bg-solid ps-[10px] pe-2"
          >
            <Txt size={12} weight="semibold" tone="onA">
              {hashtag(selected.name)}
            </Txt>
            <Txt size={14} weight="bold" tone="onA">
              ×
            </Txt>
          </Pressable>
        ) : null}
        <View className="min-w-[140px] flex-1">
          <Field
            label={selected ? 'Change hashtag' : 'Find a hashtag'}
            value={query}
            onChangeText={(text) => setQuery(text && !text.startsWith('#') ? `#${text}` : text)}
            onSubmitEditing={() => matches[0] && choose(matches[0])}
            autoCapitalize="none"
            autoCorrect={false}
            className="h-[36px]"
            error={error}
          />
        </View>
      </View>
      {matches.length > 0 ? (
        <View className="mt-2 flex-row flex-wrap gap-1.5">
          {matches.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => choose(c)}
              accessibilityRole="button"
              className="h-[30px] flex-row items-center rounded-[9px] border border-border bg-transparent px-[10px]"
            >
              <Txt size={12} tone="ink2">
                {hashtag(c.name)}
              </Txt>
            </Pressable>
          ))}
        </View>
      ) : null}
      {query.length > 1 && matches.length === 0 ? (
        <Txt size={12} tone="ink3" auto className="mt-2">
          No hashtag matches “{query}”. Pick one of the topics we have.
        </Txt>
      ) : null}
    </View>
  );
}
