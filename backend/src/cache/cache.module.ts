import { Global, Module } from '@nestjs/common';
import { CacheService } from './cache.service';
import { CacheDiagnosticsController } from './cache-diagnostics.controller';

@Global()
@Module({
  providers: [CacheService],
  controllers: [CacheDiagnosticsController],
  exports: [CacheService],
})
export class CacheModule {}
