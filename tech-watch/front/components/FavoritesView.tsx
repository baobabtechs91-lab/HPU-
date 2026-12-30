'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, Article } from '../lib/api';
import { getToken } from '../lib/auth';
import ArticleCard from './ArticleCard';

export default function FavoritesView() {
  const [token, setToken] = useState<string | null>(null);
  const [items, setItems] = useState<Article[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = getToken();
    setToken(t);
    if (!t) return;
    api
      .favorites(t)
      .then((res) => setItems(res.items))
      .catch((e) => setError((e as Error).message));
  }, []);

  if (!token) {
    return (
      <section>
        <h1>Mes favoris</h1>
        <p>
          Connectez-vous pour voir vos favoris. <Link href="/login">Se connecter</Link>
        </p>
      </section>
    );
  }

  return (
    <section>
      <h1>Mes favoris</h1>
      {error && <p className="error">{error}</p>}
      {!error && items.length === 0 && <p>Aucun favori pour le moment.</p>}
      <div className="grid">
        {items.map((article) => (
          <ArticleCard
            key={article.id}
            article={article}
            token={token}
            initialFavorited
            onUnfavorite={(id) => setItems((current) => current.filter((a) => a.id !== id))}
          />
        ))}
      </div>
    </section>
  );
}
