import type { EndOption } from '@consensus/shared';
import { useState } from 'react';
import { endsAtFor } from '../../lib/endDate';

/**
 * The close time of the chosen length, fixed when the choice changes so the
 * "Closes" note, the preview and the form all name the same moment instead of
 * drifting with every keystroke elsewhere.
 */
export function useEndsAt(value: EndOption): Date | null {
  const [fixed, setFixed] = useState(() => ({ value, at: endsAtFor(value, new Date()) }));
  // State set during render: the new choice takes its moment right here, not on the next keystroke.
  if (fixed.value !== value) setFixed({ value, at: endsAtFor(value, new Date()) });
  return fixed.at;
}
