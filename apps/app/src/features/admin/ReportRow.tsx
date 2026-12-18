import type { AdminReport, ModerationAction } from '@consensus/shared';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { errorText } from '../../api/errors';
import { isApiError } from '../../api/client';
import { ACTION_LABEL, actionsFor, isDestructive } from './adminRules';
import { useAdminAction } from './useAdmin';

/** Max reason length (LIMITS.reportReason). */
const REASON_MAX = 500;

function targetHref(r: AdminReport) {
  if (r.targetType === 'debate') return `/d/${r.targetId}` as const;
  if (r.targetType === 'user') return `/u/${r.targetPreview}` as const;
  return null;
}

/** One reported target in the queue: preview, latest reason, and the actions that fit its state. */
export function ReportRow({ report }: { report: AdminReport }) {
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

  const href = targetHref(report);
  const error = mutation.error ? (isApiError(mutation.error) ? mutation.error.message : errorText(mutation.error)) : null;

  return (
    <View className="gap-2 rounded-xl border border-border bg-surface p-4">
      <View className="flex-row flex-wrap items-center gap-2">
        <Text className="text-xs font-semibold uppercase text-muted">{report.targetType}</Text>
        <Text className="text-xs text-muted">· {report.targetStatus}</Text>
        <Text className="text-xs font-semibold text-danger">
          · {report.reportCount} report{report.reportCount === 1 ? '' : 's'}
        </Text>
      </View>
      <Text className="text-base text-fg" style={{ writingDirection: 'auto' }} numberOfLines={4}>
        {report.targetPreview}
      </Text>
      {href ? (
        <Link href={href} className="text-sm text-primary">
          Open
        </Link>
      ) : null}
      <Text className="text-sm text-muted" style={{ writingDirection: 'auto' }}>
        Latest reason ({report.reporter.displayName}): {report.reason}
      </Text>
      {actions.length > 0 ? (
        <>
          <TextInput
            value={note}
            onChangeText={setNote}
            maxLength={REASON_MAX}
            placeholder="Note for the log (optional)"
            className="rounded-lg border border-border bg-bg px-3 py-2 text-fg"
            style={{ writingDirection: 'auto' }}
          />
          <View className="flex-row flex-wrap gap-2">
            {actions.map((a) => (
              <Pressable
                key={a}
                disabled={mutation.isPending}
                onPress={() => run(a)}
                accessibilityRole="button"
                className={`rounded-full px-4 py-1.5 ${isDestructive(a) ? 'bg-danger' : 'border border-border'} ${mutation.isPending ? 'opacity-50' : ''}`}
              >
                <Text className={`text-sm font-semibold ${isDestructive(a) ? 'text-onPrimary' : 'text-fg'}`}>
                  {ACTION_LABEL[a]}
                </Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}
