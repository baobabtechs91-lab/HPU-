'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, Article } from '../lib/api';

interface Props {
  article: Article;
  token: string | null;
  initialFavorited?: boolean;
  onUnfavorite?: (id: string) => void;
}

export default function ArticleCard({ article, token, initialFavorited, onUnfavorite }: Props) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(initialFavorited ?? false);
  const [error, setError] = useState<string | null>(null);

  const toggleFavorite = async () => {
    if (!token) {
      router.push('/login');
      return;
    }
    try {
      if (favorited) {
        await api.removeFavorite(token, article.id);
        setFavorited(false);
        onUnfavorite?.(article.id);
      } else {
        await api.addFavorite(token, article.id);
        setFavorited(true);
      }
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const date = article.published_at
    ? new Date(article.published_at).toLocaleDateString('fr-FR', { timeZone: 'UTC' })
    : null;

  return (
    <article className="card">
      <div className="card-header">
        {article.source_name && <span className="badge">{article.source_name}</span>}
        {date && <time>{date}</time>}
      </div>
      <h2>
        <a href={article.url} target="_blank" rel="noopener noreferrer">
          {article.title}
        </a>
      </h2>
      {article.summary && <p>{article.summary}</p>}
      {article.keywords.length > 0 && (
        <div className="chips">
          {article.keywords.map((k) => (
            <span key={k} className="chip">
              {k}
            </span>
          ))}
        </div>
      )}
      <div className="card-actions">
        <button onClick={toggleFavorite}>{favorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}</button>
        {error && <span className="error">{error}</span>}
      </div>
    </article>
  );
}
