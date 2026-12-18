import { zodResolver } from '@hookform/resolvers/zod';
import { createDebateBodySchema, DAILY_DEBATE_LIMIT, LIMITS, type CreateDebateBody, type CreateDebateInput } from '@consensus/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { errorText } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import { getMe } from '../../api/users';
import { useCategories } from '../../hooks/useCategories';
import { useCreateDebate } from '../../hooks/useCreateDebate';
import { useSimilar } from '../../hooks/useSimilar';
import { DebateCard } from '../feed/DebateCard';
import { buildPreview } from './buildPreview';
import { HashtagPicker } from './HashtagPicker';
import { DailyLimitNote, DailyLimitReached } from './DailyLimitNote';
import { EndDatePicker } from './EndDatePicker';
import { SimilarBanner } from './SimilarBanner';
import { TagInput } from './TagInput';
import { TextField } from './TextField';

const DEFAULTS: CreateDebateInput = {
  title: '',
  description: '',
  sideALabel: '',
  sideBLabel: '',
  categoryId: 0,
  endsIn: 'none',
  tags: [],
};

type Props = { onInvalid?: () => void };

export function CreateDebateForm({ onInvalid }: Props) {
  const router = useRouter();
  const me = useQuery({ queryKey: qk.me, queryFn: getMe });
  const categories = useCategories();
  const create = useCreateDebate();
  const { control, handleSubmit, formState } = useForm<CreateDebateInput, unknown, CreateDebateBody>({
    resolver: zodResolver(createDebateBodySchema),
    defaultValues: DEFAULTS,
    shouldFocusError: true,
  });
  const values = useWatch({ control });
  const similar = useSimilar(values.title ?? '');
  const limitReached = (me.data?.debatesCreatedToday ?? 0) >= DAILY_DEBATE_LIMIT;

  const onSubmit = handleSubmit(
    (body) => {
      create.mutate(body, { onSuccess: (d) => router.replace(`/d/${d.id}`) });
    },
    (errors) => {
      // Side-label errors sit lower; focusing the field already brings it into view.
      if (errors.title || errors.description) onInvalid?.();
    },
  );

  if (limitReached) return <DailyLimitReached />;

  return (
    <View className="gap-5">
      <DailyLimitNote createdToday={me.data?.debatesCreatedToday} />

      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <TextField
            label="Question"
            placeholder="Should cities ban cars downtown?"
            value={field.value}
            onChangeText={field.onChange}
            ref={field.ref}
            onBlur={field.onBlur}
            maxLength={LIMITS.title}
            error={fieldState.error?.message}
          />
        )}
      />
      <SimilarBanner items={similar.data ?? []} />

      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <TextField
            label="Context (optional)"
            value={field.value ?? ''}
            onChangeText={field.onChange}
            ref={field.ref}
            onBlur={field.onBlur}
            maxLength={LIMITS.description}
            multiline
            error={fieldState.error?.message}
          />
        )}
      />

      <View className="gap-4 md:flex-row">
        {(['sideALabel', 'sideBLabel'] as const).map((name) => (
          <View key={name} className="md:flex-1">
            <Controller
              control={control}
              name={name}
              render={({ field, fieldState }) => (
                <TextField
                  label={name === 'sideALabel' ? 'Side A' : 'Side B'}
                  placeholder={name === 'sideALabel' ? 'Yes, ban them' : 'No, keep them'}
                  value={field.value}
                  onChangeText={field.onChange}
                  ref={field.ref}
            onBlur={field.onBlur}
                  maxLength={LIMITS.sideLabel}
                  error={fieldState.error?.message}
                  hint="Locked after the first vote."
                />
              )}
            />
          </View>
        ))}
      </View>

      <Controller
        control={control}
        name="categoryId"
        render={({ field, fieldState }) => (
          <HashtagPicker
            categories={categories.data ?? []}
            value={field.value || undefined}
            onChange={field.onChange}
            error={fieldState.error ? 'Pick a topic' : undefined}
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

      <Controller
        control={control}
        name="endsIn"
        render={({ field }) => <EndDatePicker value={field.value ?? 'none'} onChange={field.onChange} />}
      />

      <View className="gap-2">
        <Text className="text-sm font-semibold text-fg">Preview</Text>
        <DebateCard debate={buildPreview(values, categories.data ?? [], me.data)} />
      </View>

      {create.isError ? <Text className="text-sm text-danger">{errorText(create.error)}</Text> : null}

      <Pressable
        onPress={() => void onSubmit()}
        disabled={create.isPending}
        accessibilityRole="button"
        className={`items-center rounded-xl py-3 ${create.isPending ? 'bg-border' : 'bg-primary'}`}
      >
        {create.isPending ? (
          <ActivityIndicator />
        ) : (
          <Text className="text-base font-semibold text-onPrimary">
            {formState.isSubmitted && !formState.isValid ? 'Fix the fields above' : 'Start debate'}
          </Text>
        )}
      </Pressable>
    </View>
  );
}
