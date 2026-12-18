import { LIMITS, type Me, patchMeBodySchema } from '@consensus/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, TextInput, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useUpdateMe } from '../../hooks/useUpdateMe';

const formSchema = patchMeBodySchema.pick({ displayName: true, bio: true }).required({ displayName: true });
type Form = { displayName: string; bio?: string | null };

type Props = { me: Me; onDone: () => void };

export function EditProfileForm({ me, onDone }: Props) {
  const update = useUpdateMe();
  const { control, handleSubmit, formState } = useForm<Form>({
    resolver: zodResolver(formSchema),
    defaultValues: { displayName: me.displayName, bio: me.bio ?? '' },
  });

  const submit = handleSubmit((values) => {
    const bio = values.bio?.trim() ? values.bio : null;
    update.mutate({ displayName: values.displayName, bio }, { onSuccess: onDone });
  });

  const input = 'rounded-xl border border-border bg-bg px-3 py-2 text-fg';
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="text-sm font-medium text-fg">Display name</Text>
      <Controller
        control={control}
        name="displayName"
        render={({ field }) => (
          <TextInput
            className={input}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={LIMITS.displayName}
            style={{ writingDirection: 'auto' }}
          />
        )}
      />
      {formState.errors.displayName ? (
        <Text className="text-sm text-danger">{formState.errors.displayName.message}</Text>
      ) : null}
      <Text className="text-sm font-medium text-fg">Bio</Text>
      <Controller
        control={control}
        name="bio"
        render={({ field }) => (
          <TextInput
            className={`${input} min-h-20`}
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={LIMITS.bio}
            multiline
            textAlignVertical="top"
            style={{ writingDirection: 'auto' }}
          />
        )}
      />
      {update.isError ? <Text className="text-sm text-danger">{errorText(update.error)}</Text> : null}
      <View className="flex-row justify-end gap-2">
        <Pressable onPress={onDone} className="rounded-full px-4 py-2">
          <Text className="font-semibold text-muted">Cancel</Text>
        </Pressable>
        <Pressable onPress={() => void submit()} disabled={update.isPending} className="rounded-full bg-primary px-4 py-2">
          <Text className="font-semibold text-onPrimary">{update.isPending ? 'Saving…' : 'Save'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
