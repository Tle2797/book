import {
  Controller,
  Delete,
  Get,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CACHE_KEYS } from './cache.constants';
import { CacheService } from './cache.service';
import type { CacheLogEntry, CacheStatus } from './cache.service';

@Controller('admin/system/cache')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class CacheDiagnosticsController {
  constructor(
    private readonly cacheService: CacheService,
    private readonly configService: ConfigService,
  ) {}

  @Get('status')
  getStatus(): CacheStatus {
    this.ensureDevelopment();
    return this.cacheService.getStatus();
  }

  @Get('logs')
  getLogs(): CacheLogEntry[] {
    this.ensureDevelopment();
    return this.cacheService.getLogs();
  }

  @Delete('books')
  async clearBooks(): Promise<{ message: string }> {
    this.ensureDevelopment();
    await Promise.all([
      this.cacheService.deleteByPattern(CACHE_KEYS.BOOK_LIST_PATTERN),
      this.cacheService.deleteByPattern('books:detail:*'),
      this.cacheService.delete(CACHE_KEYS.POPULAR_BOOKS),
    ]);
    return { message: 'ล้าง Cache หนังสือแล้ว' };
  }

  @Delete('categories')
  async clearCategories(): Promise<{ message: string }> {
    this.ensureDevelopment();
    await this.cacheService.invalidateCategoryCache();
    return { message: 'ล้าง Cache หมวดหมู่และหนังสือแล้ว' };
  }

  private ensureDevelopment(): void {
    if (
      this.configService.get<string>('NODE_ENV', 'development') === 'production'
    ) {
      throw new NotFoundException();
    }
  }
}
