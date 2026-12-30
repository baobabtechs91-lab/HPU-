const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'you', 'your', 'how', 'what', 'why',
  'les', 'des', 'une', 'est', 'dans', 'pour', 'avec', 'pas', 'sur', 'aux', 'com', 'www',
]);

export function extractKeywords(text: string, max = 8): string[] {
  const words = text
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/i)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return [...new Set(words)].slice(0, max);
}
