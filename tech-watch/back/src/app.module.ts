import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { RateLimitMiddleware } from './common/rate-limit.middleware';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { ArticlesModule } from './articles/articles.module';
import { FavoritesModule } from './favorites/favorites.module';
import { SourcesModule } from './sources/sources.module';
import { IngestModule } from './ingest/ingest.module';

@Module({
  imports: [DatabaseModule, AuthModule, ArticlesModule, FavoritesModule, SourcesModule, IngestModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RateLimitMiddleware).forRoutes('auth');
  }
}
