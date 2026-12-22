import * as Linking from 'expo-linking';
import { Platform, Share } from 'react-native';

/** The app's public address on the web, when it has one: EXPO_PUBLIC_WEB_URL. Links shared from a phone point there. */
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/$/, '');

/**
 * A whole link to somewhere in the app. A bare path only opens for somebody who
 * is already on this page. From a phone without a public address to point at,
 * it is the app's own link, which opens the app in anybody who has it.
 */
export function linkTo(path: string): string {
  if (Platform.OS === 'web') return `${window.location.origin}${path}`;
  return WEB_URL ? `${WEB_URL}${path}` : Linking.createURL(path);
}

/** Offer the link to a debate: the system share sheet, or a copy on the web. Says whether it worked. */
export async function shareLink(path: string, title: string): Promise<boolean> {
  try {
    if (Platform.OS === 'web') {
      await navigator.clipboard.writeText(linkTo(path));
      return true;
    }
    await Share.share({ message: `${title} — ${linkTo(path)}` });
    return true;
  } catch {
    return false;
  }
}
