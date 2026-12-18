import type { DebateDetail } from '@consensus/shared';
import Head from 'expo-router/head';
import { API_URL } from '../../api/config';

type Props = { debate: DebateDetail };

/** Page title + share preview tags for a debate (web). */
export function DebateHead({ debate }: Props) {
  const title = `${debate.title} · Consensus`;
  const description = debate.description ?? `${debate.sideALabel} vs ${debate.sideBLabel}. Which side changes your mind?`;
  const image = API_URL ? `${API_URL}/v1/og/debates/${debate.id}.png` : null;
  return (
    <Head>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta property="og:title" content={debate.title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content="website" />
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      {image && <meta name="twitter:image" content={image} />}
    </Head>
  );
}
