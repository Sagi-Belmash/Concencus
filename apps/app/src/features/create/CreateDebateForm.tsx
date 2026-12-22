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
import { useEffect } from 'react';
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
import { useBreakpoints } from '../../ui/useBreakpoints';
import { Txt } from '../../ui/Txt';
import { buildPreview } from './buildPreview';
import { CreateRail } from './CreateRail';
import { CreateSkeleton } from './CreateSkeleton';
import { DailyLimitNote } from './DailyLimitNote';
import { DebatePreview } from './DebatePreview';
import { EndDatePicker } from './EndDatePicker';
import { HashtagPicker } from './HashtagPicker';
import { SimilarBanner } from './SimilarBanner';
import { TagInput } from './TagInput';
import { useEndsAt } from './useEndsAt';

const DEFAULTS: CreateDebateInput = {
  title: '',
  description: '',
  // The prototype's own starters, so the preview reads like a posted debate from the first look.
  sideALabel: 'Should be',
  sideBLabel: 'Should not',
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
  const { wide } = useBreakpoints();
  const { control, handleSubmit, setValue } = useForm<CreateDebateInput, unknown, CreateDebateBody>({
    resolver: zodResolver(createDebateBodySchema),
    defaultValues: DEFAULTS,
    shouldFocusError: true,
  });
  const values = useWatch({ control });
  const similar = useSimilar(values.title ?? '');
  const createdToday = me.data?.debatesCreatedToday ?? 0;
  // One moment per length choice: the "Closes" note, the preview and the form all say the same thing.
  const endsAt = useEndsAt(values.endsIn ?? 'none');
  // The topic is the form's select: the first one is chosen from the start, as in the prototype.
  const firstCategory = categories.data?.[0];
  useEffect(() => {
    if (firstCategory && !values.categoryId) setValue('categoryId', firstCategory.id);
  }, [firstCategory, values.categoryId, setValue]);

  // BackLink's own fallback: Cancel works from a deep link too.
  const cancel = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const onSubmit = handleSubmit(
    (body) => {
      create.mutate(body, {
        onSuccess: (d) => {
          router.replace(`/d/${d.id}`);
        },
      });
    },
    (errors) => {
      // Side-label errors sit lower; focusing the field already brings it into view.
      if (errors.title || errors.description) onInvalid?.();
    },
  );

  // The limit is decided before the form mounts, so the gate never replaces a half-typed one.
  if (me.isPending) return <CreateSkeleton />;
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
    <View className="flex-col gap-[26px]">
      <View className={wide ? 'flex-row items-start gap-[22px]' : 'flex-col gap-[22px]'}>
        <View className={wide ? 'min-w-0 max-w-form flex-1' : 'min-w-0'}>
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

            <View className="flex-col gap-2.5">
              <View className="flex-row flex-wrap gap-[14px]">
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
              render={({ field }) => (
                <EndDatePicker value={field.value ?? 'none'} onChange={field.onChange} endsAt={endsAt} />
              )}
            />

            <View>
              {create.isError ? (
                <Txt size={12} tone="danger" auto className="mb-3">
                  {errorText(create.error)}
                </Txt>
              ) : null}
              <View className="flex-row flex-wrap items-center gap-3 pt-1">
                <DailyLimitNote createdToday={me.data?.debatesCreatedToday} />
                <View className="flex-1" />
                <Button label="Cancel" variant="outline" onPress={cancel} />
                <Button
                  label={create.isPending ? 'Publishing…' : 'Publish debate'}
                  variant="solid"
                  busy={create.isPending}
                  onPress={() => void onSubmit()}
                />
              </View>
            </View>
          </Card>
        </View>
        <CreateRail debatesLeft={DAILY_DEBATE_LIMIT - createdToday} sticky={wide} />
      </View>

      <View className="max-w-form">
        <Txt size={12} weight="medium" tone="ink2" className="mb-[10px]">
          How it will look in the feed
        </Txt>
        <DebatePreview
          debate={buildPreview(values, categories.data ?? [], me.data)}
          category={categories.data?.find((c) => c.id === values.categoryId) ?? null}
          endsLabel={values.endsIn && values.endsIn !== 'none' ? values.endsIn : null}
        />
      </View>
    </View>
  );
}
