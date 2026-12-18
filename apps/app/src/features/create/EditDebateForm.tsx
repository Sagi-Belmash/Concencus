import { zodResolver } from '@hookform/resolvers/zod';
import { createDebateFieldsSchema, LIMITS, type DebateDetail } from '@consensus/shared';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { z } from 'zod';
import { errorText } from '../../api/errors';
import { SideBadge } from '../../components/SideBadge';
import { useEditDebate } from '../../hooks/useEditDebate';
import { TagInput } from './TagInput';
import { TextField } from './TextField';

const editSchema = createDebateFieldsSchema.pick({ title: true, description: true, tags: true });
type EditInput = z.input<typeof editSchema>;
type EditOutput = z.output<typeof editSchema>;

function useMinutesLeft(until: string): number {
  const calc = () => Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 60_000));
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const t = setInterval(() => setLeft(calc()), 15_000);
    return () => clearInterval(t);
  }, [until]);
  return left;
}

export function EditDebateForm({ debate }: { debate: DebateDetail }) {
  const router = useRouter();
  const edit = useEditDebate(debate.id);
  const minutesLeft = useMinutesLeft(debate.editableUntil);
  const { control, handleSubmit } = useForm<EditInput, unknown, EditOutput>({
    resolver: zodResolver(editSchema),
    defaultValues: { title: debate.title, description: debate.description ?? '', tags: debate.tags },
  });
  const open = minutesLeft > 0;

  const onSubmit = handleSubmit((v) => {
    edit.mutate(
      { title: v.title, description: v.description ? v.description : null, tags: v.tags },
      { onSuccess: () => router.back() },
    );
  });

  return (
    <View className="gap-5">
      <Text className={`text-sm ${open ? 'text-muted' : 'font-semibold text-danger'}`}>
        {open
          ? `You can edit the question and hashtags for ${minutesLeft} more ${minutesLeft === 1 ? 'minute' : 'minutes'}.`
          : 'Debates can only be edited in the first 10 minutes.'}
      </Text>

      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            label="Question"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={LIMITS.title}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <TextField
            label="Context (optional)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={LIMITS.description}
            multiline
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="tags"
        render={({ field, fieldState }) => (
          <TagInput value={field.value ?? []} onChange={field.onChange} error={fieldState.error?.message} />
        )}
      />

      <View className="gap-2">
        <Text className="text-sm font-semibold text-fg">Sides</Text>
        <View className="flex-row flex-wrap gap-2">
          <SideBadge side="A" label={debate.sideALabel} />
          <SideBadge side="B" label={debate.sideBLabel} />
        </View>
        <Text className="text-xs text-muted">Side labels can't be changed here.</Text>
      </View>

      {edit.isError ? <Text className="text-sm text-danger">{errorText(edit.error)}</Text> : null}

      <Pressable
        onPress={() => void onSubmit()}
        disabled={!open || edit.isPending}
        accessibilityRole="button"
        className={`items-center rounded-xl py-3 ${!open || edit.isPending ? 'bg-border' : 'bg-primary'}`}
      >
        {edit.isPending ? <ActivityIndicator /> : <Text className="text-base font-semibold text-onPrimary">Save</Text>}
      </Pressable>
    </View>
  );
}
