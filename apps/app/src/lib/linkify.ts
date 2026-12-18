export type Segment = { text: string; href: string | null };

// http(s) URLs and bare www. hosts; trailing punctuation stays outside the link.
const URL_RE = /https?:\/\/\S*[^\s.,;:!?)\]'"]|\bwww\.\S*[^\s.,;:!?)\]'"]/gi;

/** Splits plain user text into text and link segments. Never produces HTML. */
export function linkify(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    const start = m.index ?? 0;
    if (start > last) out.push({ text: text.slice(last, start), href: null });
    const url = m[0];
    out.push({ text: url, href: /^https?:\/\//i.test(url) ? url : `https://${url}` });
    last = start + url.length;
  }
  if (last < text.length) out.push({ text: text.slice(last), href: null });
  return out;
}
