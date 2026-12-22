import { usePathname, useRouter } from 'expo-router';
import { useAuthState, signInHref } from '../auth';
import { Button } from '../ui/Button';
import { AccountButton } from './AccountButton';

/** Your picture when you are signed in; the way in when you are not. */
export function AccountSlot({ onPress, open }: { onPress: () => void; open: boolean }) {
  const { signedIn } = useAuthState();
  const pathname = usePathname();
  const router = useRouter();
  if (signedIn) return <AccountButton onPress={onPress} open={open} />;
  return <Button label="Sign in" variant="solid" align="center" onPress={() => router.push(signInHref(pathname))} />;
}
