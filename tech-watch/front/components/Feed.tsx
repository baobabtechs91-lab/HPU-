'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, Article } from '../lib/api';
import { getToken } from '../lib/auth';
import ArticleCard from './ArticleCard';
import KeywordFilter from './KeywordFilter';

const PAGE_SIZE = 20;

export default function Feed() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const keywords = searchParams.get('keywords') ?? '';
  const q = searchParams.get('q') ?? '';
  const source = searchParams.get('source') ?? '';
  const page = Math.max(1, Number(searchParams.get('page') ?? '1'));

  const [items, setItems] = useState<Article[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    setToken(getToken());
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .articles({ keywords: keywords || undefined, q: q || undefined, source: source || undefined, page })
      .then((res) => {
        if (cancelled) return;
        setItems(res.items);
        setTotal(res.total ?? res.items.length);
      })
      .catch((e) => !cancelled && setError((e as Error).message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [keywords, q, source, page]);

  const goToPage = (target: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(target));
    router.push(`/?${params.toString()}`);
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <section>
      <h1>Veille tech</h1>
      <KeywordFilter />
      {loading && <p>Chargement…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p>Aucun article. Lancez l&apos;ingestion depuis la page Sources ou attendez le prochain cycle.</p>
      )}
      <div className="grid">
        {items.map((article) => (
          <ArticleCard key={article.id} article={article} token={token} />
        ))}
      </div>
      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => goToPage(page - 1)}>
            Précédent
          </button>
          <span>
            Page {page} / {totalPages} ({total} articles)
          </span>
          <button disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
            Suivant
          </button>
        </div>
      )}
    </section>
  );
}
