import { Link } from 'expo-router';
import { Logo } from '../ui/Logo';

/** The wordmark: back to the feed from anywhere. */
export function LogoLink() {
  return (
    // A real link, so it opens in a new tab like any other. It navigates rather than pushes by default: the wordmark on the feed must not stack another feed.
    <Link href="/" accessibilityLabel="Consensus, back to the feed" className="flex-row items-center gap-[9px]">
      <Logo height={23} />
    </Link>
  );
}
