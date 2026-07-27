import { ConfigService } from '@nestjs/config';
import { CacheService } from './cache.service';

describe('CacheService fallback', () => {
  it('returns a cache miss without failing when Redis is not configured', async () => {
    const config = {
      get: jest.fn((_key: string, fallback?: unknown) => fallback),
    };
    const service = new CacheService(config as unknown as ConfigService);

    await expect(service.onModuleInit()).resolves.toBeUndefined();
    await expect(service.get('books:list:test')).resolves.toBeNull();
    await expect(
      service.set('books:list:test', { ok: true }, 60),
    ).resolves.toBeUndefined();
    expect(service.getStatus()).toEqual({
      configured: false,
      connected: false,
      ready: false,
    });
  });
});
