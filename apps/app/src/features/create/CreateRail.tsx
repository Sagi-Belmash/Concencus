import { View } from 'react-native';
import { webStyle } from '../../ui/webStyles';
import { Txt } from '../../ui/Txt';
import { RailCard } from './RailCard';
import { RailLine } from './RailLine';

const TIPS: { lead: string; rest: string }[] = [
  { lead: 'Two sides, not three.', rest: 'If a reasonable person could want a third option, the split has nowhere to move.' },
  { lead: 'Put the strongest version of both in the description.', rest: 'Including the one you disagree with.' },
  { lead: 'Name the sides, do not number them.', rest: '“Abolish it” and “Keep it” beat “Yes” and “No” on every card.' },
];

// Sticky is web-only: native keeps the rail in place below the form.
const stickyStyle = webStyle({ position: 'sticky', top: 74 } as never);

/** Beside the form: what makes a debate work, and what locks when. */
export function CreateRail({ debatesLeft, sticky = false }: { debatesLeft: number; sticky?: boolean }) {
  return (
    <View
      className={`min-w-0 flex-col gap-3 ${sticky ? 'w-[300px] shrink-0' : ''}`}
      style={sticky ? stickyStyle : undefined}
    >
      <RailCard title="What makes one work">
        <View className="gap-[14px]">
          {TIPS.map((tip) => (
            <Txt key={tip.lead} size={13} tone="ink2" auto className="leading-5">
              <Txt size={13} weight="medium" tone="ink">
                {tip.lead}
              </Txt>{' '}
              {tip.rest}
            </Txt>
          ))}
        </View>
      </RailCard>
      <RailCard title="What locks, and when">
        <View className="gap-[11px]">
          <RailLine lead="The title and description stay editable for " strong="ten minutes" />
          <RailLine lead="The two side labels lock " strong="the moment somebody votes" rest=", which can be seconds." />
          <RailLine lead="You have " strong={String(debatesLeft)} rest=" debates left today." />
        </View>
      </RailCard>
    </View>
  );
}
