import type { AdminReport, ModerationAction } from '@consensus/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { errorText } from '../../api/errors';
import { isApiError } from '../../api/client';
import { Button } from '../../ui/Button';
import { Field } from '../../ui/Field';
import { Tag } from '../../ui/Tags';
import { Txt } from '../../ui/Txt';
import { ACTION_LABEL, actionsFor, isDestructive } from './adminRules';
import { useAdminAction } from './useAdmin';

/** Max reason length (LIMITS.reportReason). */
const REASON_MAX = 500;

/** One reported target in the queue: preview, latest reason, and the actions that fit its state. */
export function ReportRow({ report }: { report: AdminReport }) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const mutation = useAdminAction();
  const open = report.status === 'open';
  const actions: ModerationAction[] = [...actionsFor(report.targetType, report.targetStatus), ...(open ? ['dismiss' as const] : [])];

  const run = (action: ModerationAction) => {
    const reason = (note.trim() || `Report: ${report.reason}`).slice(0, REASON_MAX);
    mutation.mutate({
      action,
      targetType: report.targetType,
      targetId: report.targetId,
      reason,
      ...(open ? { reportId: report.id } : {}),
    });
  };

  const href =
    report.targetType === 'debate'
      ? `/d/${report.targetId}`
      : report.targetType === 'user'
        ? `/u/${report.targetPreview}`
        : null;
  const error = mutation.error ? (isApiError(mutation.error) ? mutation.error.message : errorText(mutation.error)) : null;

  return (
    <View className="flex-col gap-3 border-t border-line py-4 first:border-t-0 first:pt-1">
      <View className="flex-row flex-wrap items-center gap-2">
        <Tag>{report.targetType}</Tag>
        <Txt size={11} tone="ink3">
          {report.targetStatus}
        </Txt>
        <Txt size={11} weight="semibold" tone="danger" className="tabular-nums">
          · {report.reportCount} {report.reportCount === 1 ? 'report' : 'reports'}
        </Txt>
        {href ? (
          <Pressable onPress={() => router.push(href)} accessibilityRole="link" className="ms-auto rounded-[9px] py-1 pe-3 ps-2">
            <Txt size={12} tone="sideA">
              Open
            </Txt>
          </Pressable>
        ) : null}
      </View>
      <Txt size={14} tone="ink" auto numberOfLines={4} className="leading-5">
        {report.targetPreview}
      </Txt>
      <Txt size={13} tone="ink2" auto className="leading-5">
        Latest reason ({report.reporter.displayName}): {report.reason}
      </Txt>
      {actions.length > 0 ? (
        <View className="flex-col gap-3">
          <Field
            label="Note for the log (optional)"
            value={note}
            onChangeText={setNote}
            maxLength={REASON_MAX}
            className="h-[36px]"
          />
          <View className="flex-row flex-wrap gap-2">
            {actions.map((action) => (
              <Button
                key={action}
                label={ACTION_LABEL[action]}
                variant={isDestructive(action) ? 'danger' : 'outline'}
                size="sm"
                disabled={mutation.isPending}
                onPress={() => run(action)}
              />
            ))}
          </View>
        </View>
      ) : null}
      {error ? (
        <Txt size={12} tone="danger" auto>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}
