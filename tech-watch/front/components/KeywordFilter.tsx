'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { api, Source } from '../lib/api';

export default function KeywordFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [keywords, setKeywords] = useState(searchParams.get('keywords') ?? '');
  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [source, setSource] = useState(searchParams.get('source') ?? '');
  const [sources, setSources] = useState<Source[]>([]);

  useEffect(() => {
    api.sources().then(setSources).catch(() => undefined);
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keywords.trim()) params.set('keywords', keywords.trim());
    if (q.trim()) params.set('q', q.trim());
    if (source) params.set('source', source);
    router.push(`/?${params.toString()}`);
  };

  return (
    <form className="filters" onSubmit={submit}>
      <input
        type="text"
        placeholder="Rechercher (titre, résumé…)"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <input
        type="text"
        placeholder="Mots-clés (ex. react, ai)"
        value={keywords}
        onChange={(e) => setKeywords(e.target.value)}
      />
      <select value={source} onChange={(e) => setSource(e.target.value)}>
        <option value="">Toutes les sources</option>
        {sources.map((s) => (
          <option key={s.id} value={s.type}>
            {s.name}
          </option>
        ))}
      </select>
      <button type="submit">Filtrer</button>
    </form>
  );
}
