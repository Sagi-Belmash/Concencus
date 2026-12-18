import { DELETED_USER_LABEL } from '@consensus/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { errorText } from '../../api/errors';
import { deleteMe } from '../../api/users';

export function DeleteAccountSection() {
  const [confirming, setConfirming] = useState(false);
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: deleteMe,
    onSuccess: () => {
      setConfirming(false);
      qc.clear();
      router.replace('/sign-in');
    },
  });

  return (
    <View className="gap-2">
      <Pressable onPress={() => setConfirming(true)} className="self-start rounded-full bg-danger px-4 py-2">
        <Text className="font-semibold text-onPrimary">Delete account</Text>
      </Pressable>
      <Modal visible={confirming} transparent animationType="fade" onRequestClose={() => setConfirming(false)}>
        <View className="flex-1 items-center justify-center bg-fg/40 p-6">
          <View className="w-full max-w-md gap-3 rounded-3xl bg-bg p-5">
            <Text className="text-lg font-semibold text-fg">Delete your account?</Text>
            <Text className="text-fg">
              Your name, avatar, email and images are erased, and your votes are hidden. Your arguments and replies stay so debates still make
              sense, shown as &ldquo;{DELETED_USER_LABEL}&rdquo;. This can&apos;t be undone.
            </Text>
            {del.isError ? <Text className="text-sm text-danger">{errorText(del.error)}</Text> : null}
            <View className="flex-row justify-end gap-2">
              <Pressable onPress={() => setConfirming(false)} className="rounded-full px-4 py-2">
                <Text className="font-semibold text-muted">Cancel</Text>
              </Pressable>
              <Pressable onPress={() => del.mutate()} disabled={del.isPending} className="rounded-full bg-danger px-4 py-2">
                <Text className="font-semibold text-onPrimary">{del.isPending ? 'Deleting…' : 'Delete forever'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
