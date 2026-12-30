import { Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IngestService } from './ingest.service';

@Controller('ingest')
export class IngestController {
  constructor(private readonly ingest: IngestService) {}

  @Post('run')
  @UseGuards(JwtAuthGuard)
  async run() {
    await this.ingest.enqueueFetchAll();
    return { queued: true };
  }
}
