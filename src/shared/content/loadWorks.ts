import raw from '../../../content/works.json';
import type { Content, Work } from './types';

const PINTEREST_HOSTS = new Set(['pinterest.com', 'www.pinterest.com']);

function isPinterest(link: string): boolean {
  try {
    const u = new URL(link);
    return u.protocol === 'https:' && PINTEREST_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

export function validateContent(content: Content): Content {
  const slugs = new Set<string>();
  for (const work of content.works) {
    if (!isPinterest(work.link)) {
      throw new Error(`works.json: "${work.slug}" needs an https Pinterest link`);
    }
    if (slugs.has(work.slug)) throw new Error(`works.json: duplicate slug "${work.slug}"`);
    slugs.add(work.slug);
  }
  return content;
}

export function loadWorks(): Content {
  return validateContent(raw as Content);
}

export type { Content, Work };
