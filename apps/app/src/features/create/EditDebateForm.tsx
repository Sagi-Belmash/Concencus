import { createDebateFieldsSchema, LIMITS, type DebateDetail } from '@consensus/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import type { z } from 'zod';
import { errorText } from '../../api/errors';
import { useEditDebate } from '../../hooks/useEditDebate';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { SideTag } from '../../ui/Tags';
import { Txt } from '../../ui/Txt';
import { TagInput } from './TagInput';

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

/** The question and what it means, for the ten minutes they may still change. */
export function EditDebateForm({ debate }: { debate: DebateDetail }) {
  const router = useRouter();
  const edit = useEditDebate(debate.id);
  const minutesLeft = useMinutesLeft(debate.editableUntil);
  const { control, handleSubmit } = useForm<EditInput, unknown, EditOutput>({
    resolver: zodResolver(editSchema),
    defaultValues: { title: debate.title, description: debate.description ?? '', tags: debate.tags },
  });
  const open = minutesLeft > 0;
  // Cancel and save both land back on the debate, deep link or not.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(`/d/${debate.id}`));

  const onSubmit = handleSubmit((v) => {
    edit.mutate(
      { title: v.title, description: v.description ? v.description : null, tags: v.tags },
      { onSuccess: goBack },
    );
  });

  return (
    <Card radius={16} padding={20} className="flex-col gap-5">
      <Txt size={13} tone={open ? 'ink2' : 'danger'} weight={open ? 'normal' : 'semibold'} auto className="leading-5">
        {open
          ? `You can edit the question and hashtags for ${minutesLeft} more ${minutesLeft === 1 ? 'minute' : 'minutes'}.`
          : 'Editable for ten minutes after you post it.'}
      </Txt>

      <Controller
        control={control}
        name="title"
        render={({ field, fieldState }) => (
          <Field
            label="The question"
            value={field.value}
            onChangeText={field.onChange}
            ref={field.ref}
            onBlur={field.onBlur}
            maxLength={LIMITS.title}
            error={fieldState.error?.message}
            editable={!open}
          />
        )}
      />
      <Controller
        control={control}
        name="description"
        render={({ field, fieldState }) => (
          <Field
            label="What you mean by it"
            multiline
            value={field.value ?? ''}
            onChangeText={field.onChange}
            ref={field.ref}
            onBlur={field.onBlur}
            maxLength={LIMITS.description}
            error={fieldState.error?.message}
            editable={!open}
          />
        )}
      />

      <Controller
        control={control}
        name="tags"
        render={({ field, fieldState }) => (
          <TagInput
            value={field.value ?? []}
            onChange={field.onChange}
            error={fieldState.error?.message}
            disabled={!open}
          />
        )}
      />

      <View className="flex-col gap-1.5">
        <Txt size={13} weight="medium" tone="ink">
          Sides
        </Txt>
        <View className="flex-row flex-wrap gap-1.5">
          <SideTag side="A" label={debate.sideALabel} />
          <SideTag side="B" label={debate.sideBLabel} />
        </View>
        <Txt size={11} tone="ink3" className="leading-4">
          Side labels can&apos;t be changed here.
        </Txt>
      </View>

      {edit.isError ? (
        <Txt size={12} tone="danger" auto>
          {errorText(edit.error)}
        </Txt>
      ) : null}

      <View className="flex-row flex-wrap justify-end gap-2">
        <Button label="Cancel" variant="ghost" onPress={goBack} />
        <Button label="Save" variant="solid" size="lg" disabled={!open} busy={edit.isPending} onPress={() => void onSubmit()} />
      </View>
    </Card>
  );
}
