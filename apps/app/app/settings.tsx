import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { errorText } from '../src/api/errors';
import { ScreenHeader } from '../src/features/profile/ScreenHeader';
import { Section } from '../src/features/profile/Section';
import { StateView } from '../src/features/profile/StateView';
import { BlockedUsersList } from '../src/features/settings/BlockedUsersList';
import { DeleteAccountSection } from '../src/features/settings/DeleteAccountSection';
import { ExportDataButton } from '../src/features/settings/ExportDataButton';
import { ShowVotesToggle } from '../src/features/settings/ShowVotesToggle';
import { useMe } from '../src/hooks/useMe';

export default function SettingsScreen() {
  const me = useMe();

  const body = () => {
    if (me.isPending) return <StateView loading />;
    if (me.isError) return <StateView message={errorText(me.error)} onRetry={() => void me.refetch()} />;
    return (
      <ScrollView className="flex-1 bg-bg" contentContainerClassName="mx-auto w-full max-w-2xl gap-8 p-4">
        <Section title="Privacy">
          <ShowVotesToggle value={me.data.showVotes} />
        </Section>
        <Section title="Blocked users">
          <BlockedUsersList users={me.data.blockedUsers} />
        </Section>
        <Section title="Your data">
          <ExportDataButton />
        </Section>
        <Section title="Danger zone">
          <DeleteAccountSection />
        </Section>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={['top']}>
      <ScreenHeader title="Settings" />
      {body()}
    </SafeAreaView>
  );
}
