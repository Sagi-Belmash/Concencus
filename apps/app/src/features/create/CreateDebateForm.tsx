import { zodResolver } from '@hookform/resolvers/zod';
import {
  createDebateBodySchema,
  DAILY_DEBATE_LIMIT,
  LIMITS,
  type CreateDebateBody,
  type CreateDebateInput,
} from '@consensus/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { errorText } from '../../api/errors';
import { qk } from '../../api/queryKeys';
import { getMe } from '../../api/users';
import { useCategories } from '../../hooks/useCategories';
import { useCreateDebate } from '../../hooks/useCreateDebate';
import { useSimilar } from '../../hooks/useSimilar';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';
import { Field } from '../../ui/Field';
import { Txt } from '../../ui/Txt';
import { toast } from '../../ui/Toast';
import { buildPreview } from './buildPreview';
import { CreateRail } from './CreateRail';
import { DailyLimitNote } from './DailyLimitNote';
import { DebatePreview } from './DebatePreview';
import { EndDatePicker } from './EndDatePicker';
import { HashtagPicker } from './HashtagPicker';
import { SimilarBanner } from './SimilarBanner';
import { TagInput } from './TagInput';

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

/** Start a debate: the question, what it means, its two sides, where it lives and how long it runs. */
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
  const createdToday = me.data?.debatesCreatedToday ?? 0;

  const onSubmit = handleSubmit(
    (body) => {
      create.mutate(body, {
        onSuccess: (d) => {
          toast('Debate published. Side labels are locked from the first vote.');
          router.replace(`/d/${d.id}`);
        },
      });
    },
    (errors) => {
      // Side-label errors sit lower; focusing the field already brings it into view.
      if (errors.title || errors.description) onInvalid?.();
    },
  );

  if (createdToday >= DAILY_DEBATE_LIMIT) {
    return (
      <EmptyState
        title={`That's ${DAILY_DEBATE_LIMIT} debates today`}
        body="You can start a new debate tomorrow. Meanwhile, jump into one that's already running."
        actionLabel="Browse debates"
        onAction={() => router.replace('/')}
      />
    );
  }

  return (
    <View className="flex-col gap-8">
      <View className="flex-row flex-wrap items-start gap-5">
        <View className="min-w-0 flex-[999_1_560px]">
          <Card radius={16} padding={20} className="flex-col gap-5">
            <Controller
              control={control}
              name="title"
              render={({ field, fieldState }) => (
                <Field
                  label="The question"
                  placeholder="Something with exactly two sides"
                  value={field.value}
                  onChangeText={field.onChange}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  maxLength={LIMITS.title}
                  error={fieldState.error?.message}
                  hint="Editable for ten minutes after you post it."
                />
              )}
            />
            <SimilarBanner items={similar.data ?? []} />

            <Controller
              control={control}
              name="description"
              render={({ field, fieldState }) => (
                <Field
                  label="What you mean by it"
                  placeholder="Give the strongest version of both sides, not just yours"
                  multiline
                  value={field.value ?? ''}
                  onChangeText={field.onChange}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  maxLength={LIMITS.description}
                  error={fieldState.error?.message}
                />
              )}
            />

            <View className="flex-col gap-1.5">
              <View className="flex-row flex-wrap gap-4">
                {(['sideALabel', 'sideBLabel'] as const).map((name) => (
                  <View key={name} className="min-w-0 flex-[1_1_200px]">
                    <Controller
                      control={control}
                      name={name}
                      render={({ field, fieldState }) => (
                        <Field
                          label={name === 'sideALabel' ? 'Side A' : 'Side B'}
                          placeholder={name === 'sideALabel' ? 'Yes, ban them' : 'No, keep them'}
                          value={field.value}
                          onChangeText={field.onChange}
                          ref={field.ref}
                          onBlur={field.onBlur}
                          maxLength={LIMITS.sideLabel}
                          error={fieldState.error?.message}
                        />
                      )}
                    />
                  </View>
                ))}
              </View>
              <Txt size={11} tone="ink3" className="leading-4">
                Side labels lock the moment the first person votes.
              </Txt>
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

            <View>
              {create.isError ? (
                <Txt size={12} tone="danger" auto className="mb-3">
                  {errorText(create.error)}
                </Txt>
              ) : null}
              <View className="flex-row flex-wrap items-center gap-3">
                <DailyLimitNote createdToday={me.data?.debatesCreatedToday} />
                <View className="flex-1" />
                <Button label="Cancel" variant="outline" onPress={() => router.back()} />
                <Button
                  label={formState.isSubmitted && !formState.isValid ? 'Fix the fields above' : 'Publish debate'}
                  variant="solid"
                  size="lg"
                  busy={create.isPending}
                  onPress={() => void onSubmit()}
                />
              </View>
            </View>
          </Card>
        </View>
        <CreateRail debatesLeft={DAILY_DEBATE_LIMIT - createdToday} />
      </View>

      <View>
        <Txt size={15} weight="semibold" tone="ink" auto className="mb-[14px] tracking-[-0.01em]">
          How it will look in the feed
        </Txt>
        <DebatePreview
          debate={buildPreview(values, categories.data ?? [], me.data)}
          category={categories.data?.find((c) => c.id === values.categoryId) ?? null}
        />
      </View>
    </View>
  );
}
