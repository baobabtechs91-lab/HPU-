import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { Job, Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { DatabaseService } from '../database/database.service';
import { fetchSource, IncomingArticle } from './fetchers';

interface SourceRow {
  id: string;
  name: string;
  url: string;
  type: string;
}

const REDIS_URL = process.env.REDIS_URL ?? 'redis://localhost:6379';
const FETCH_INTERVAL_MS = 30 * 60 * 1000;

@Injectable()
export class IngestService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(IngestService.name);
  private readonly queue: Queue;
  private readonly worker: Worker;
  private readonly queueConnection: IORedis;
  private readonly workerConnection: IORedis;
  private timer?: NodeJS.Timeout;

  constructor(private readonly db: DatabaseService) {
    this.queueConnection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });
    this.workerConnection = new IORedis(REDIS_URL, { maxRetriesPerRequest: null });
    this.queue = new Queue('ingest', { connection: this.queueConnection });
    this.worker = new Worker('ingest', (job) => this.process(job), {
      connection: this.workerConnection,
    });
    this.worker.on('failed', (job, err) => {
      this.logger.error(`Job ${job?.id} failed: ${err.message}`);
    });
  }

  async onApplicationBootstrap() {
    await this.enqueueFetchAll();
    this.timer = setInterval(() => void this.enqueueFetchAll(), FETCH_INTERVAL_MS);
  }

  async onApplicationShutdown() {
    if (this.timer) clearInterval(this.timer);
    await this.worker.close();
    await this.queue.close();
    this.queueConnection.disconnect();
    this.workerConnection.disconnect();
  }

  async enqueueFetchAll() {
    await this.queue.add('fetch-all', {});
  }

  private async process(job: Job) {
    if (job.name !== 'fetch-all') return;
    const { rows } = await this.db.pool.query<SourceRow>(
      'SELECT id, name, url, type FROM sources WHERE active = true',
    );
    for (const source of rows) {
      try {
        const articles = await fetchSource(source);
        await this.upsertArticles(source.id, articles);
        this.logger.log(`Source ${source.name}: ${articles.length} articles`);
      } catch (e) {
        this.logger.error(`Source ${source.name} failed: ${(e as Error).message}`);
      }
    }
  }

  private async upsertArticles(sourceId: string, articles: IncomingArticle[]) {
    for (const article of articles) {
      await this.db.pool.query(
        `INSERT INTO articles (source_id, external_id, title, url, summary, published_at, keywords)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (source_id, external_id) DO UPDATE SET
           title = EXCLUDED.title,
           url = EXCLUDED.url,
           summary = EXCLUDED.summary,
           published_at = EXCLUDED.published_at,
           keywords = EXCLUDED.keywords`,
        [
          sourceId,
          article.externalId,
          article.title,
          article.url,
          article.summary,
          article.publishedAt,
          article.keywords,
        ],
      );
    }
  }
}
