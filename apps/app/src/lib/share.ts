import { Platform, Share } from 'react-native';

/** Offer the link to a debate: the system share sheet, or a copy on the web. Says whether it worked. */
export async function shareLink(path: string, title: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      return true;
    }
    await Share.share({ message: `${title} — ${path}` });
    return true;
  } catch {
    return false;
  }
}
