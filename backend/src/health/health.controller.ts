import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CacheService } from '../cache/cache.service';

@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService,
  ) {}

  @Get()
  async check() {
    let database = false;
    try {
      await this.dataSource.query('SELECT 1');
      database = true;
    } catch {
      database = false;
    }
    const cache = this.cacheService.getStatus();
    return {
      status: database ? 'ok' : 'degraded',
      database,
      redis: cache.ready,
      timestamp: new Date().toISOString(),
    };
  }
}
