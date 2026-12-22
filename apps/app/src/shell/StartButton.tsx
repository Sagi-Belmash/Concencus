import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { Txt } from '../ui/Txt';
import { Button } from '../ui/Button';

/** "Start a debate": the thing you can do from anywhere. A button on a wide screen, a plus on a phone. */
export function StartButton({ narrow }: { narrow: boolean }) {
  const router = useRouter();
  if (narrow) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Start a debate"
        onPress={() => router.push('/new')}
        className="h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-solid"
      >
        <Txt size={21} weight="medium" tone="onA" className="leading-none">
          +
        </Txt>
      </Pressable>
    );
  }
  return <Button label="Start a debate" variant="solid" align="center" onPress={() => router.push('/new')} />;
}
