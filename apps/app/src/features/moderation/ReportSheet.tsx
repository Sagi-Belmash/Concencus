import { LIMITS, type ReportTargetType } from '@consensus/shared';
import { useState } from 'react';
import { View } from 'react-native';
import { errorText } from '../../api/errors';
import { useReport } from '../../hooks/useReport';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { TextArea } from '../../ui/TextArea';
import { Txt } from '../../ui/Txt';

type Props = { open: boolean; onClose: () => void; targetType: ReportTargetType; targetId: string };

/** Tell the moderators what is wrong with a post, a debate or a person. */
export function ReportSheet({ open, onClose, targetType, targetId }: Props) {
  const [reason, setReason] = useState('');
  const report = useReport();

  const close = () => {
    setReason('');
    report.reset();
    onClose();
  };
  const submit = () => report.mutate({ targetType, targetId, reason: reason.trim() });

  return (
    <Sheet
      open={open}
      onClose={close}
      title={report.isSuccess ? 'Thanks, we’ll review it.' : `Report this ${targetType}`}
    >
      {report.isSuccess ? (
        <>
          <Txt size={14} tone="ink2" className="mt-3 leading-[21px]">
            Our moderators look at every report.
          </Txt>
          <View className="mt-5 flex-row justify-end">
            <Button label="Done" variant="solid" onPress={close} />
          </View>
        </>
      ) : (
        <>
          <TextArea
            className="mt-3"
            accessibilityLabel="What's wrong with it?"
            placeholder="What's wrong with it?"
            value={reason}
            onChangeText={setReason}
            maxLength={LIMITS.reportReason}
            minHeight={96}
            autoFocus
          />
          <View className="mt-1 flex-row items-center">
            {report.isError ? (
              <Txt size={12} tone="danger" auto>
                {errorText(report.error)}
              </Txt>
            ) : null}
            <View className="flex-1" />
            <Txt size={11} tone="ink3" className="tabular-nums">
              {reason.length}/{LIMITS.reportReason}
            </Txt>
          </View>
          <View className="mt-4 flex-row flex-wrap justify-end gap-2">
            <Button label="Cancel" variant="ghost" onPress={close} />
            <Button label="Report" variant="danger" onPress={submit} disabled={!reason.trim()} busy={report.isPending} />
          </View>
        </>
      )}
    </Sheet>
  );
}
