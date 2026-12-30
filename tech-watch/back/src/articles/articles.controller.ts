import { Controller, Get, Param, Query } from '@nestjs/common';
import { ArticlesService } from './articles.service';

@Controller('articles')
export class ArticlesController {
  constructor(private readonly articles: ArticlesService) {}

  @Get()
  list(
    @Query('q') q?: string,
    @Query('keywords') keywords?: string,
    @Query('source') source?: string,
    @Query('page') pageRaw?: string,
    @Query('limit') limitRaw?: string,
  ) {
    const page = Math.max(1, Number(pageRaw) || 1);
    const limit = Math.min(50, Math.max(1, Number(limitRaw) || 20));
    const keywordsList = (keywords ?? '')
      .split(',')
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    return this.articles.list({ q, keywords: keywordsList, source, page, limit });
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.articles.getById(id);
  }
}
