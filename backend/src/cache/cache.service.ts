import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import { CACHE_KEYS, CACHE_LOG_LIMIT, CACHE_TTL } from './cache.constants';
import { generateBookDetailKey, generateBookListKey } from './cache-key.util';

type RedisClient = ReturnType<typeof createClient>;

export interface CacheLogEntry {
  timestamp: string;
  event:
    | 'CACHE HIT'
    | 'CACHE MISS'
    | 'CACHE SET'
    | 'CACHE INVALIDATED'
    | 'REDIS UNAVAILABLE';
  key: string;
}

export interface CacheStatus {
  configured: boolean;
  connected: boolean;
  ready: boolean;
}

@Injectable()
export class CacheService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(CacheService.name);
  private readonly client: RedisClient | null;
  private readonly logs: CacheLogEntry[] = [];

  constructor(private readonly configService: ConfigService) {
    const redisUrl = this.configService.get<string>('REDIS_URL')?.trim();
    this.client = redisUrl
      ? createClient({
          url: redisUrl,
          socket: {
            connectTimeout: 3_000,
            reconnectStrategy: (retries) =>
              retries >= 3 ? false : Math.min(retries * 200, 1_000),
          },
        })
      : null;
    this.client?.on('error', () => {
      this.record('REDIS UNAVAILABLE', 'connection');
    });
  }

  async onModuleInit(): Promise<void> {
    if (!this.client) {
      this.record('REDIS UNAVAILABLE', 'not-configured');
      return;
    }
    try {
      await this.client.connect();
    } catch {
      this.record('REDIS UNAVAILABLE', 'connection');
    }
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.client?.isOpen) {
      await this.client.close();
    }
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.client?.isReady) {
      this.record('REDIS UNAVAILABLE', key);
      return null;
    }
    try {
      const value = await this.client.get(key);
      if (value === null) {
        this.record('CACHE MISS', key);
        return null;
      }
      this.record('CACHE HIT', key);
      return JSON.parse(value) as T;
    } catch {
      this.record('REDIS UNAVAILABLE', key);
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    if (!this.client?.isReady) {
      this.record('REDIS UNAVAILABLE', key);
      return;
    }
    try {
      await this.client.set(key, JSON.stringify(value), { EX: ttlSeconds });
      this.record('CACHE SET', key);
    } catch {
      this.record('REDIS UNAVAILABLE', key);
    }
  }

  async setRaw(
    key: string,
    value: string,
    ttlSeconds: number,
  ): Promise<boolean> {
    if (!this.client?.isReady) {
      this.record('REDIS UNAVAILABLE', key);
      return false;
    }
    try {
      await this.client.set(key, value, { EX: ttlSeconds });
      return true;
    } catch {
      this.record('REDIS UNAVAILABLE', key);
      return false;
    }
  }

  async getRaw(key: string): Promise<string | null> {
    if (!this.client?.isReady) {
      this.record('REDIS UNAVAILABLE', key);
      return null;
    }
    try {
      return await this.client.get(key);
    } catch {
      this.record('REDIS UNAVAILABLE', key);
      return null;
    }
  }

  async getAndDeleteRaw(key: string): Promise<string | null> {
    if (!this.client?.isReady) {
      this.record('REDIS UNAVAILABLE', key);
      return null;
    }
    try {
      return await this.client.getDel(key);
    } catch {
      this.record('REDIS UNAVAILABLE', key);
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    if (!this.client?.isReady) return;
    try {
      await this.client.del(key);
      this.record('CACHE INVALIDATED', key);
    } catch {
      this.record('REDIS UNAVAILABLE', key);
    }
  }

  async deleteByPattern(pattern: string): Promise<void> {
    if (!this.client?.isReady) return;
    try {
      for await (const result of this.client.scanIterator({
        MATCH: pattern,
        COUNT: 100,
      })) {
        const keys = Array.isArray(result) ? result : [result];
        if (keys.length > 0) {
          await this.client.del(keys);
        }
      }
      this.record('CACHE INVALIDATED', pattern);
    } catch {
      this.record('REDIS UNAVAILABLE', pattern);
    }
  }

  generateBookListKey = generateBookListKey;

  async invalidateBookCache(bookId?: number): Promise<void> {
    await Promise.all([
      this.deleteByPattern(CACHE_KEYS.BOOK_LIST_PATTERN),
      this.delete(CACHE_KEYS.POPULAR_BOOKS),
      bookId
        ? this.delete(generateBookDetailKey(bookId))
        : this.deleteByPattern('books:detail:*'),
      this.invalidateDashboardCache(),
    ]);
  }

  async invalidateCategoryCache(): Promise<void> {
    await Promise.all([
      this.delete(CACHE_KEYS.CATEGORIES),
      this.deleteByPattern(CACHE_KEYS.BOOK_LIST_PATTERN),
      this.deleteByPattern('books:detail:*'),
      this.delete(CACHE_KEYS.POPULAR_BOOKS),
    ]);
  }

  async invalidateDashboardCache(): Promise<void> {
    await this.delete(CACHE_KEYS.DASHBOARD);
  }

  getStatus(): CacheStatus {
    return {
      configured: this.client !== null,
      connected: this.client?.isOpen ?? false,
      ready: this.client?.isReady ?? false,
    };
  }

  getLogs(): CacheLogEntry[] {
    return [...this.logs].reverse();
  }

  getTtl() {
    return CACHE_TTL;
  }

  private record(event: CacheLogEntry['event'], key: string): void {
    this.logs.push({ timestamp: new Date().toISOString(), event, key });
    if (this.logs.length > CACHE_LOG_LIMIT) this.logs.shift();
    if (
      this.configService.get<string>('NODE_ENV', 'development') !== 'production'
    ) {
      if (event === 'REDIS UNAVAILABLE') {
        this.logger.warn(`${event}: ${key}`);
      } else {
        this.logger.debug(`${event}: ${key}`);
      }
    }
  }
}
