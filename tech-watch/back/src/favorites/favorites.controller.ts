import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, AuthUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { FavoritesService } from './favorites.service';

@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.favorites.list(user.id);
  }

  @Post(':articleId')
  add(@CurrentUser() user: AuthUser, @Param('articleId') articleId: string) {
    return this.favorites.add(user.id, articleId);
  }

  @Delete(':articleId')
  remove(@CurrentUser() user: AuthUser, @Param('articleId') articleId: string) {
    return this.favorites.remove(user.id, articleId);
  }
}
