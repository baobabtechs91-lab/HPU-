import Parser from 'rss-parser';
import { assertPublicUrl } from './ssrf.guard';
import { extractKeywords } from './keywords';

export interface IncomingArticle {
  externalId: string;
  title: string;
  url: string;
  summary: string | null;
  publishedAt: string | null;
  keywords: string[];
}

interface SourceRow {
  id: string;
  name: string;
  url: string;
  type: string;
}

async function fetchJson(url: string, headers: Record<string, string> = {}) {
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${url}`);
  return res.json();
}

interface HnHit {
  objectID: string;
  title: string | null;
  url: string | null;
  created_at: string | null;
  _tags?: string[];
}

async function fetchHackerNews(source: SourceRow): Promise<IncomingArticle[]> {
  const data = (await fetchJson(
    `${source.url}?tags=front_page&hitsPerPage=50`,
  )) as { hits: HnHit[] };
  return data.hits.map((hit) => ({
    externalId: String(hit.objectID),
    title: hit.title ?? 'Sans titre',
    url: hit.url ?? `https://news.ycombinator.com/item?id=${hit.objectID}`,
    summary: null,
    publishedAt: hit.created_at ?? null,
    keywords: extractKeywords(`${hit.title ?? ''} ${(hit._tags ?? []).join(' ')}`),
  }));
}

async function fetchGitHub(source: SourceRow): Promise<IncomingArticle[]> {
  const since = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const headers: Record<string, string> = {
    'User-Agent': 'tech-watch',
    Accept: 'application/vnd.github+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const data = (await fetchJson(
    `${source.url}?q=created:>${since}&sort=stars&order=desc&per_page=50`,
    headers,
  )) as { items: Array<Record<string, string | number>> };
  return data.items.map((item) => ({
    externalId: String(item.id),
    title: `${item.full_name} (★${item.stargazers_count})`,
    url: String(item.html_url),
    summary: (item.description as string) ?? null,
    publishedAt: (item.created_at as string) ?? null,
    keywords: extractKeywords(`${item.full_name} ${item.description ?? ''}`),
  }));
}

async function fetchRss(source: SourceRow): Promise<IncomingArticle[]> {
  await assertPublicUrl(source.url);
  const parser = new Parser({ timeout: 15_000, maxRedirects: 3 });
  const feed = await parser.parseURL(source.url);
  return feed.items.slice(0, 50).map((item) => ({
    externalId: item.guid ?? item.link ?? `title:${item.title}`,
    title: item.title ?? 'Sans titre',
    url: item.link ?? source.url,
    summary: item.contentSnippet ?? null,
    publishedAt: item.isoDate ?? (item.pubDate ? new Date(item.pubDate).toISOString() : null),
    keywords: extractKeywords(`${item.title ?? ''} ${item.contentSnippet ?? ''}`),
  }));
}

export async function fetchSource(source: SourceRow): Promise<IncomingArticle[]> {
  switch (source.type) {
    case 'hackernews':
      return fetchHackerNews(source);
    case 'github':
      return fetchGitHub(source);
    default:
      return fetchRss(source);
  }
}
