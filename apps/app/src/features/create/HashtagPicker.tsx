import type { Category } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { hashtag, matchCategories } from '../../lib/hashtag';

type Props = { categories: Category[]; value: number | undefined; onChange: (id: number) => void; error?: string };

export function HashtagPicker({ categories, value, onChange, error }: Props) {
  const [query, setQuery] = useState('');
  const selected = categories.find((c) => c.id === value);
  const matches = matchCategories(query, categories).filter((c) => c.id !== value);
  const choose = (c: Category) => {
    onChange(c.id);
    setQuery('');
  };

  return (
    <View className="gap-1.5">
      <Text className="text-sm font-semibold text-fg">Hashtag</Text>
      <View className={`flex-row flex-wrap items-center gap-2 rounded-xl border bg-bg px-3 py-2 ${error ? 'border-danger' : 'border-border'}`}>
        {selected ? (
          <View className="flex-row items-center gap-1 rounded-full bg-primary py-1 pe-1 ps-3">
            <Text className="text-sm font-semibold text-onPrimary">{hashtag(selected.name)}</Text>
            <Pressable
              onPress={() => onChange(0)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${hashtag(selected.name)}`}
              className="h-5 w-5 items-center justify-center rounded-full"
            >
              <Text className="text-sm font-bold text-onPrimary">×</Text>
            </Pressable>
          </View>
        ) : null}
        <TextInput
          value={query}
          onChangeText={(t) => setQuery(t && !t.startsWith('#') ? `#${t}` : t)}
          onSubmitEditing={() => matches[0] && choose(matches[0])}
          placeholder={selected ? 'Change hashtag' : '#topic'}
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Hashtag"
          className="min-w-24 flex-1 py-0.5 text-base text-fg"
          style={{ writingDirection: 'auto' }}
        />
      </View>
      <View className="flex-row flex-wrap gap-2">
        {matches.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => choose(c)}
            accessibilityRole="button"
            className="rounded-full border border-border bg-bg px-3 py-1"
          >
            <Text className="text-sm font-medium text-primary">{hashtag(c.name)}</Text>
          </Pressable>
        ))}
        {query.length > 1 && matches.length === 0 ? (
          <Text className="text-xs text-muted">No hashtag matches “{query}”. Pick one of the topics we have.</Text>
        ) : null}
      </View>
      {error ? <Text className="text-xs text-danger">{error}</Text> : null}
    </View>
  );
}
