import { type ReportTargetType } from '@consensus/shared';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { errorText } from '../../api/errors';
import { useReport } from '../../hooks/useReport';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { Txt } from '../../ui/Txt';

type Props = { open: boolean; onClose: () => void; targetType: ReportTargetType; targetId: string };

// The design's fixed reasons. A report still needs one, chosen here; the free-text note is not in the design.
const REASONS = ['Abuse or harassment', 'Spam', 'Personal information', 'Off topic'] as const;

/** Tell the moderators what is wrong with a post, a debate or a person. */
export function ReportSheet({ open, onClose, targetType, targetId }: Props) {
  // The reason on its way to the server, so a slow answer cannot send a second one.
  const [pending, setPending] = useState<string | null>(null);
  const report = useReport();

  const close = () => {
    setPending(null);
    report.reset();
    onClose();
  };
  const send = (reason: string) => {
    setPending(reason);
    report.mutate({ targetType, targetId, reason }, { onSettled: () => setPending(null) });
  };

  return (
    <Sheet open={open} onClose={close} title={report.isSuccess ? 'Thanks, we’ll review it.' : 'Report this'}>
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
          <Txt size={13} tone="ink2" className="mt-3 leading-[21px]">
            A moderator reads every report. Nothing is hidden automatically.
          </Txt>
          <View className="mt-4 flex-col gap-2">
            {REASONS.map((reason) => (
              <Pressable
                key={reason}
                accessibilityRole="button"
                accessibilityLabel={`Report: ${reason}`}
                accessibilityState={{ busy: pending === reason || undefined, disabled: pending !== null || undefined }}
                disabled={pending !== null}
                onPress={() => send(reason)}
                className="h-[38px] flex-row items-center rounded-[10px] border border-line bg-transparent px-[14px]"
              >
                <Txt size={13} tone="ink">
                  {reason}
                </Txt>
              </Pressable>
            ))}
          </View>
          {report.isError ? (
            <Txt size={12} tone="danger" auto className="mt-2">
              {errorText(report.error)}
            </Txt>
          ) : null}
        </>
      )}
    </Sheet>
  );
}
