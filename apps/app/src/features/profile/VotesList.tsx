import type { ProfileVote } from '@consensus/shared';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SideTag } from '../../ui/Tags';
import { Txt } from '../../ui/Txt';

type Props = {
  /** The votes, or null when they are kept off the profile. */
  votes: ProfileVote[] | null;
  /** A small note above the rows, when the viewer needs one. */
  note?: string;
  /** Stands in for the rows while they are hidden. */
  privateNote: string;
};

/** The debates someone voted in, and the side they took. Or the line that says they would rather not say. */
export function VotesList({ votes, note, privateNote }: Props) {
  const router = useRouter();
  return (
    <View className="mt-[26px]">
      <Txt size={15} weight="semibold" tone="ink" heading={2} className="tracking-[-0.01em]">
        Votes
      </Txt>
      {votes === null ? (
        <Txt size={13} tone="ink2" className="mt-2.5 leading-[21px]">
          {privateNote}
        </Txt>
      ) : (
        <>
          {note ? (
            <Txt size={12} tone="ink3" className="mb-1 mt-2.5">
              {note}
            </Txt>
          ) : null}
          {votes.length === 0 ? (
            <Txt size={13} tone="ink3" className="mt-2.5 py-3">
              No votes yet.
            </Txt>
          ) : (
            <View>
              {votes.map((vote) => (
                <Pressable
                  key={vote.debateId}
                  onPress={() => router.push(`/d/${vote.debateId}`)}
                  accessibilityRole="link"
                  className="flex-row items-center gap-3 border-b border-line py-[11px]"
                >
                  <View className="min-w-0 flex-1">
                    <Txt size={13} weight="medium" tone="ink" auto numberOfLines={2}>
                      {vote.debateTitle}
                    </Txt>
                  </View>
                  <SideTag side={vote.side} label={vote.sideLabel} />
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}
