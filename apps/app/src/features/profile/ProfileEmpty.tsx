import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { Txt } from '../../ui/Txt';

/** A profile with nothing on it yet: what fills it over time, and the two ways to begin. */
export function ProfileEmpty() {
  const router = useRouter();
  return (
    <View className="items-center pt-[34px]">
      <View className="max-w-[520px] items-center">
        <Icon name="user" size={44} className="text-ink3" />
        <Txt size={24} weight="semibold" tone="ink" accessibilityRole="header" className="mt-[18px] tracking-[-0.02em]">
          Nothing on your profile yet
        </Txt>
        <Txt size={14} tone="ink2" className="mt-2.5 text-center leading-[24px]">
          Your profile fills up on its own: the debates you voted in, the arguments you wrote and the minds you changed.
          The quickest way to start is to answer one question.
        </Txt>
        <View className="mt-[22px] flex-row flex-wrap justify-center gap-2.5">
          <Button label="Find a debate" variant="solid" size="xl" align="center" onPress={() => router.push('/')} />
          <Button label="Start one of your own" variant="outline" size="xl" align="center" onPress={() => router.push('/new')} />
        </View>
      </View>
    </View>
  );
}
