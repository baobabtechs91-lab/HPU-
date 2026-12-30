import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class FavoritesService {
  constructor(private readonly db: DatabaseService) {}

  async list(userId: string) {
    const { rows } = await this.db.pool.query(
      `SELECT a.id, a.title, a.url, a.summary, a.published_at, a.keywords,
              s.name AS source_name, s.type AS source_type, f.created_at AS favorited_at
       FROM favorites f
       JOIN articles a ON a.id = f.article_id
       LEFT JOIN sources s ON s.id = a.source_id
       WHERE f.user_id = $1
       ORDER BY f.created_at DESC`,
      [userId],
    );
    return { items: rows };
  }

  async add(userId: string, articleId: string) {
    await this.db.pool.query(
      `INSERT INTO favorites (user_id, article_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [userId, articleId],
    );
    return { ok: true };
  }

  async remove(userId: string, articleId: string) {
    await this.db.pool.query('DELETE FROM favorites WHERE user_id = $1 AND article_id = $2', [
      userId,
      articleId,
    ]);
    return { ok: true };
  }
}
