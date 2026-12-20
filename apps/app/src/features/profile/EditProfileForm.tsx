import { LIMITS, type Me, patchMeBodySchema } from '@consensus/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { errorText } from '../../api/errors';
import { useUpdateMe } from '../../hooks/useUpdateMe';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Txt } from '../../ui/Txt';

const formSchema = patchMeBodySchema.pick({ displayName: true, bio: true }).required({ displayName: true });
type Form = { displayName: string; bio?: string | null };

type Props = { me: Me; onDone: () => void };

/** Display name and bio, in the sheet "Edit profile" opens. */
export function EditProfileForm({ me, onDone }: Props) {
  const update = useUpdateMe();
  const { control, handleSubmit } = useForm<Form>({
    resolver: zodResolver(formSchema),
    defaultValues: { displayName: me.displayName, bio: me.bio ?? '' },
  });

  const submit = handleSubmit((values) => {
    const bio = values.bio?.trim() ? values.bio : null;
    update.mutate({ displayName: values.displayName, bio }, { onSuccess: onDone });
  });

  return (
    <View className="mt-4 flex-col gap-5">
      <Controller
        control={control}
        name="displayName"
        render={({ field, fieldState }) => (
          <Field
            label="Display name"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={LIMITS.displayName}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="bio"
        render={({ field, fieldState }) => (
          <Field
            label="Bio"
            multiline
            value={field.value ?? ''}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            maxLength={LIMITS.bio}
            error={fieldState.error?.message}
          />
        )}
      />
      {update.isError ? (
        <Txt size={12} tone="danger" auto>
          {errorText(update.error)}
        </Txt>
      ) : null}
      <View className="flex-row flex-wrap justify-end gap-2">
        <Button label="Cancel" variant="ghost" onPress={onDone} />
        <Button label="Save" variant="solid" onPress={() => void submit()} busy={update.isPending} />
      </View>
    </View>
  );
}
