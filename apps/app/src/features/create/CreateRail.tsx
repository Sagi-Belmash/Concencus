import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Txt } from '../../ui/Txt';

const TIPS: { lead: string; rest: string }[] = [
  { lead: 'Two sides, not three.', rest: 'If a reasonable person could want a third option, the split has nowhere to move.' },
  { lead: 'Put the strongest version of both in the description.', rest: 'Including the one you disagree with.' },
  { lead: 'Name the sides, do not number them.', rest: '“Abolish it” and “Keep it” beat “Yes” and “No” on every card.' },
];

/** Beside the form: what makes a debate work, and what locks when. */
export function CreateRail({ debatesLeft }: { debatesLeft: number }) {
  return (
    <View className="min-w-0 flex-[1_1_260px] flex-col gap-4">
      <RailCard title="What makes one work">
        {TIPS.map((tip) => (
          <Txt key={tip.lead} size={13} tone="ink2" auto className="leading-5">
            <Txt size={13} weight="semibold" tone="ink">
              {tip.lead}
            </Txt>{' '}
            {tip.rest}
          </Txt>
        ))}
      </RailCard>
      <RailCard title="What locks, and when">
        <Line lead="The title and description stay editable for " strong="ten minutes" />
        <Line lead="The two side labels lock " strong="the moment somebody votes" rest=", which can be seconds." />
        <Line lead="You have " strong={String(debatesLeft)} rest=" debates left today." />
      </RailCard>
    </View>
  );
}

function RailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-3 rounded-[14px] border border-line bg-card p-4">
      <Txt size={13} weight="semibold" tone="ink">
        {title}
      </Txt>
      {children}
    </View>
  );
}

function Line({ lead, strong, rest = '.' }: { lead: string; strong: string; rest?: string }) {
  return (
    <Txt size={13} tone="ink2" auto className="leading-5">
      {lead}
      <Txt size={13} weight="semibold" tone="ink">
        {strong}
      </Txt>
      {rest}
    </Txt>
  );
}
