import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class SourcesService {
  constructor(private readonly db: DatabaseService) {}

  async list() {
    const { rows } = await this.db.pool.query(`
      SELECT s.id, s.name, s.url, s.type, s.active, COUNT(a.id)::int AS article_count
      FROM sources s
      LEFT JOIN articles a ON a.source_id = s.id
      GROUP BY s.id
      ORDER BY s.name
    `);
    return rows;
  }

  async create(name: string, url: string) {
    const { rows } = await this.db.pool.query(
      `INSERT INTO sources (name, url, type) VALUES ($1, $2, 'rss') RETURNING id, name, url, type`,
      [name, url],
    );
    return rows[0];
  }

  async remove(id: string) {
    await this.db.pool.query('DELETE FROM sources WHERE id = $1', [id]);
    return { ok: true };
  }
}
