import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { errorText } from '../../api/errors';
import { exportMe } from '../../api/users';
import { Button } from '../../ui/Button';
import { Txt } from '../../ui/Txt';
import { saveJson } from './saveJson';

/** Settings: everything this account has written, as one file. */
export function ExportDataButton() {
  const file = `consensus-export-${new Date().toISOString().slice(0, 10)}.json`;
  // The ready line belongs to one attempt only: starting again or leaving the section clears it.
  const [done, setDone] = useState(false);
  const exp = useMutation({
    mutationFn: async () => saveJson(file, await exportMe()),
  });

  return (
    <View>
      <View className="flex-row flex-wrap items-center gap-5 border-b border-line py-4">
        <Txt size={14} tone="ink" auto className="min-w-0 flex-1">
          Export everything you have written
        </Txt>
        <Button
          label="Download JSON"
          variant="outline"
          icon="download"
          align="center"
          busy={exp.isPending}
          onPress={() => {
            setDone(false);
            exp.mutate(undefined, { onSuccess: () => setDone(true) });
          }}
        />
      </View>
      {done ? (
        <Txt size={12} tone="ok" className="mt-3">
          {file} is ready.
        </Txt>
      ) : null}
      {exp.isError ? (
        <Txt size={12} tone="danger" auto className="mt-3">
          {errorText(exp.error)}
        </Txt>
      ) : null}
    </View>
  );
}
