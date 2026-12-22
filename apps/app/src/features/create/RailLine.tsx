import { Txt } from '../../ui/Txt';

/** One sentence of "What locks, and when": a plain lead, the part that matters in ink, and the rest. */
export function RailLine({ lead, strong, rest = '.' }: { lead: string; strong: string; rest?: string }) {
  return (
    <Txt size={13} tone="ink2" auto className="leading-5">
      {lead}
      <Txt size={13} weight="medium" tone="ink">
        {strong}
      </Txt>
      {rest}
    </Txt>
  );
}
