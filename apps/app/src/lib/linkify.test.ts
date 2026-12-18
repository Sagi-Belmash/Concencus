import { describe, expect, it } from 'vitest';
import { linkify } from './linkify';

describe('linkify', () => {
  it('returns plain text untouched', () => {
    expect(linkify('no links here')).toEqual([{ text: 'no links here', href: null }]);
  });
  it('links http(s) URLs and leaves trailing punctuation out', () => {
    expect(linkify('see https://a.org/x?y=1.')).toEqual([
      { text: 'see ', href: null },
      { text: 'https://a.org/x?y=1', href: 'https://a.org/x?y=1' },
      { text: '.', href: null },
    ]);
  });
  it('links bare www. hosts with an https scheme', () => {
    expect(linkify('go to www.test.org now')).toEqual([
      { text: 'go to ', href: null },
      { text: 'www.test.org', href: 'https://www.test.org' },
      { text: ' now', href: null },
    ]);
  });
  it('ignores www inside a word and non-http schemes', () => {
    expect(linkify('foowww.bar javascript:alert(1)')).toEqual([{ text: 'foowww.bar javascript:alert(1)', href: null }]);
  });
});
