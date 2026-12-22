import { describe, expect, it } from 'vitest';
import { loadWorks, validateContent } from './loadWorks';

const base = { title: 't', subtitle: 's' };
const work = (link: string, slug = 'a') => ({
  slug,
  title: 'A',
  image: '/a.webp',
  w: 1,
  h: 1,
  description: '',
  link,
});

describe('loadWorks', () => {
  it('loads the real content', () => {
    expect(loadWorks().works.length).toBeGreaterThanOrEqual(4);
  });
  it('rejects non-https and non-Pinterest links', () => {
    expect(() => validateContent({ ...base, works: [work('http://pinterest.com/x/')] })).toThrow();
    expect(() => validateContent({ ...base, works: [work('https://evil.com/x/')] })).toThrow();
    expect(() =>
      validateContent({ ...base, works: [work('https://notpinterest.com/x/')] }),
    ).toThrow();
  });
  it('rejects look-alike hosts', () => {
    for (const host of ['pinterest.evil.com', 'pinterest.com.evil.com', 'evilpinterest.com']) {
      expect(() =>
        validateContent({ ...base, works: [work('https://' + host + '/x/')] }),
      ).toThrow();
    }
  });
  it('rejects duplicate slugs', () => {
    const l = 'https://www.pinterest.com/u/b/';
    expect(() => validateContent({ ...base, works: [work(l), work(l)] })).toThrow();
  });
});
