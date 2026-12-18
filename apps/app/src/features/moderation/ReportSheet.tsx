import { LIMITS, type ReportTargetType } from '@consensus/shared';
import { useState } from 'react';
import { Modal, Pressable, Text, TextInput, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useReport } from '../../hooks/useReport';

type Props = { visible: boolean; onClose: () => void; targetType: ReportTargetType; targetId: string };

export function ReportSheet({ visible, onClose, targetType, targetId }: Props) {
  const [reason, setReason] = useState('');
  const report = useReport();

  const close = () => {
    setReason('');
    report.reset();
    onClose();
  };
  const submit = () => report.mutate({ targetType, targetId, reason: reason.trim() });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable className="flex-1 justify-end bg-fg/40 sm:items-center sm:justify-center" onPress={close}>
        <Pressable className="w-full gap-3 rounded-t-3xl bg-bg p-5 sm:max-w-md sm:rounded-3xl" onPress={() => {}}>
          {report.isSuccess ? (
            <>
              <Text className="text-lg font-semibold text-fg">Thanks, we&apos;ll review it.</Text>
              <Text className="text-muted">Our moderators look at every report.</Text>
              <Pressable onPress={close} className="self-end rounded-full bg-primary px-4 py-2">
                <Text className="font-semibold text-onPrimary">Done</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text className="text-lg font-semibold text-fg">Report this {targetType}</Text>
              <TextInput
                className="min-h-24 rounded-xl border border-border bg-surface px-3 py-2 text-fg"
                placeholder="What's wrong with it?"
                value={reason}
                onChangeText={setReason}
                maxLength={LIMITS.reportReason}
                multiline
                textAlignVertical="top"
                style={{ writingDirection: 'auto' }}
                autoFocus
              />
              <Text className="text-end text-xs text-muted">
                {reason.length}/{LIMITS.reportReason}
              </Text>
              {report.isError ? <Text className="text-sm text-danger">{errorText(report.error)}</Text> : null}
              <View className="flex-row justify-end gap-2">
                <Pressable onPress={close} className="rounded-full px-4 py-2">
                  <Text className="font-semibold text-muted">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={submit}
                  disabled={!reason.trim() || report.isPending}
                  className={`rounded-full bg-danger px-4 py-2 ${!reason.trim() ? 'opacity-50' : ''}`}
                >
                  <Text className="font-semibold text-onPrimary">{report.isPending ? 'Sending…' : 'Report'}</Text>
                </Pressable>
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
