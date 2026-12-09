import { describe, expect, it } from 'vitest';
import { decodeHtmlEntities, escapeHtml } from './escapeHtml';

describe('escapeHtml', () => {
  it('escapes markup and quotes', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;');
  });

  it('round-trips through decodeHtmlEntities', () => {
    const text = `<b>"5 > 3" & it's &lt;</b>`;
    expect(decodeHtmlEntities(escapeHtml(text))).toBe(text);
  });

  it('decodes &amp; last so an escaped entity stays literal', () => {
    expect(decodeHtmlEntities('&amp;lt;&nbsp;&#039;')).toBe("&lt; '");
  });
});
