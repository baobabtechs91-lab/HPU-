'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { api, Source } from '../lib/api';
import { getToken } from '../lib/auth';

export default function SourcesView() {
  const [sources, setSources] = useState<Source[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = () => api.sources().then(setSources).catch((e) => setError((e as Error).message));

  useEffect(() => {
    setToken(getToken());
    void load();
  }, []);

  const addSource = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    try {
      await api.addSource(token, name, url);
      setName('');
      setUrl('');
      setMessage('Source ajoutée, elle sera fetchée au prochain cycle.');
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const runIngest = async () => {
    if (!token) return;
    try {
      await api.triggerIngest(token);
      setMessage('Ingestion lancée.');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <section>
      <h1>Sources</h1>
      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}
      <table>
        <thead>
          <tr>
            <th>Nom</th>
            <th>Type</th>
            <th>URL</th>
            <th>Articles</th>
          </tr>
        </thead>
        <tbody>
          {sources.map((s) => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>{s.type}</td>
              <td>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.url}
                </a>
              </td>
              <td>{s.article_count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {token ? (
        <>
          <h2>Ajouter un flux RSS</h2>
          <form className="filters" onSubmit={addSource}>
            <input type="text" placeholder="Nom" required value={name} onChange={(e) => setName(e.target.value)} />
            <input
              type="url"
              placeholder="https://example.com/feed.xml"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <button type="submit">Ajouter</button>
          </form>
          <button onClick={runIngest}>Lancer l&apos;ingestion maintenant</button>
        </>
      ) : (
        <p>
          <Link href="/login">Connectez-vous</Link> pour ajouter une source ou lancer l&apos;ingestion.
        </p>
      )}
    </section>
  );
}
