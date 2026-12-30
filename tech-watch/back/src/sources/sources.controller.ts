import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { IsString, IsUrl, MinLength } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SourcesService } from './sources.service';

class CreateSourceDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsUrl({ require_protocol: true })
  url!: string;
}

@Controller('sources')
export class SourcesController {
  constructor(private readonly sources: SourcesService) {}

  @Get()
  list() {
    return this.sources.list();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateSourceDto) {
    return this.sources.create(dto.name, dto.url);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.sources.remove(id);
  }
}
