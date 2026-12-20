import { DELETED_USER_LABEL } from '@consensus/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { errorText } from '../../api/errors';
import { deleteMe } from '../../api/users';
import { useMe } from '../../hooks/useMe';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Txt } from '../../ui/Txt';

type Props = { onDeleted: () => Promise<void> };

/** Settings: erase this account. It asks for the username first, because it cannot be taken back. */
export function DeleteAccountSection({ onDeleted }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const me = useMe().data;
  const del = useMutation({
    mutationFn: deleteMe,
    onSuccess: async () => {
      setConfirming(false);
      await onDeleted();
    },
  });
  const sure = me !== undefined && typed.trim() === me.username;

  return (
    <View className="mt-2.5">
      <Txt size={13} tone="ink2" auto className="leading-5">
        Your name, avatar and email are erased and your votes stop being visible anywhere. What you wrote stays, under
        &ldquo;{DELETED_USER_LABEL}&rdquo;, because the debates it sits in belong to everyone who read them.
      </Txt>
      {confirming ? (
        <View className="mt-4 rounded-[12px] bg-raised p-4">
          <Txt size={13} weight="medium" tone="ink">
            This cannot be undone
          </Txt>
          <Txt size={12} tone="ink2" auto className="mt-1.5 leading-[19px]">
            Type your username to confirm. Everything personal is purged within 30 days.
          </Txt>
          <View className="mt-3 flex-row flex-wrap items-center gap-[10px]">
            <View className="min-w-0 flex-[1_1_150px]">
              <Field
                label={me?.username ?? 'Username'}
                value={typed}
                onChangeText={setTyped}
                className="h-[36px]"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            <Button
              label="Cancel"
              className="h-[36px]"
              onPress={() => {
                setConfirming(false);
                setTyped('');
              }}
            />
            <Button label="Delete" variant="danger" className="h-[36px]" disabled={!sure} busy={del.isPending} onPress={() => del.mutate()} />
          </View>
        </View>
      ) : (
        <Button label="Delete account" variant="danger" icon="trash" className="mt-4" onPress={() => setConfirming(true)} />
      )}
      {del.isError ? (
        <Txt size={12} tone="danger" auto className="mt-2">
          {errorText(del.error)}
        </Txt>
      ) : null}
    </View>
  );
}
