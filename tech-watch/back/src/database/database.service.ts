import { Injectable, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { SCHEMA_SQL } from './schema';

@Injectable()
export class DatabaseService implements OnModuleInit {
  readonly pool: Pool;

  constructor() {
    this.pool = process.env.DATABASE_URL
      ? new Pool({ connectionString: process.env.DATABASE_URL })
      : new Pool({
          host: process.env.POSTGRES_HOST ?? 'localhost',
          port: Number(process.env.POSTGRES_PORT ?? 5432),
          user: process.env.POSTGRES_USER ?? 'postgres',
          password: process.env.POSTGRES_PASSWORD ?? 'postgres',
          database: process.env.POSTGRES_DB ?? 'techwatch',
        });
  }

  async onModuleInit() {
    await this.pool.query(SCHEMA_SQL);
    const { rows } = await this.pool.query('SELECT COUNT(*)::int AS count FROM sources');
    if (rows[0].count === 0) {
      await this.pool.query(`
        INSERT INTO sources (name, url, type) VALUES
          ('Hacker News', 'https://hn.algolia.com/api/v1/search', 'hackernews'),
          ('GitHub Trending', 'https://api.github.com/search/repositories', 'github')
      `);
    }
  }
}
