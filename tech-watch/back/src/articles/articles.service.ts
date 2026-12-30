import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface ArticleQuery {
  q?: string;
  keywords: string[];
  source?: string;
  page: number;
  limit: number;
}

@Injectable()
export class ArticlesService {
  constructor(private readonly db: DatabaseService) {}

  async list(query: ArticleQuery) {
    const conditions: string[] = [];
    const values: unknown[] = [];

    if (query.q) {
      values.push(`%${query.q}%`);
      conditions.push(`(a.title ILIKE $${values.length} OR a.summary ILIKE $${values.length})`);
    }
    if (query.keywords.length > 0) {
      values.push(query.keywords);
      conditions.push(`a.keywords && $${values.length}::text[]`);
    }
    if (query.source) {
      values.push(query.source);
      conditions.push(`s.type = $${values.length}`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const from = 'FROM articles a LEFT JOIN sources s ON s.id = a.source_id';

    const countResult = await this.db.pool.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count ${from} ${where}`,
      values,
    );

    values.push(query.limit, (query.page - 1) * query.limit);
    const { rows } = await this.db.pool.query(
      `SELECT a.id, a.title, a.url, a.summary, a.published_at, a.keywords,
              s.name AS source_name, s.type AS source_type
       ${from} ${where}
       ORDER BY a.published_at DESC NULLS LAST
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values,
    );

    return { items: rows, total: countResult.rows[0].count, page: query.page, limit: query.limit };
  }

  async getById(id: string) {
    const { rows } = await this.db.pool.query(
      `SELECT a.id, a.title, a.url, a.summary, a.published_at, a.keywords,
              s.name AS source_name, s.type AS source_type
       FROM articles a LEFT JOIN sources s ON s.id = a.source_id
       WHERE a.id = $1`,
      [id],
    );
    return rows[0] ?? null;
  }
}
