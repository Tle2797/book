import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import Joi from 'joi';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { BooksModule } from './books/books.module';
import { BorrowsModule } from './borrows/borrows.module';
import { CacheModule } from './cache/cache.module';
import { CategoriesModule } from './categories/categories.module';
import { createDatabaseOptions } from './database/database.config';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthModule } from './health/health.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ReservationsModule } from './reservations/reservations.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'test', 'production')
          .default('development'),
        DATABASE_URL: Joi.string().uri().required(),
        DB_SSL: Joi.boolean().truthy('true').falsy('false').default(false),
        REDIS_URL: Joi.string().uri().allow('').optional(),
        PORT: Joi.number().port().default(3001),
        JWT_SECRET: Joi.string().min(32).required(),
        JWT_EXPIRES_IN: Joi.string()
          .pattern(/^\d+[smhd]$/)
          .default('1d'),
        FRONTEND_URL: Joi.string().uri().default('http://localhost:3000'),
        BACKEND_URL: Joi.string().uri().default('http://localhost:3001'),
        MAIL_HOST: Joi.string().allow('').optional(),
        MAIL_PORT: Joi.number().port().empty('').default(587),
        MAIL_USER: Joi.string().allow('').optional(),
        MAIL_PASSWORD: Joi.string().allow('').optional(),
        MAIL_FROM: Joi.string().allow('').optional(),
        PASSWORD_RESET_OTP_EXPIRES_SECONDS: Joi.number()
          .integer()
          .min(60)
          .max(600)
          .default(60),
        PASSWORD_RESET_EXPIRES_SECONDS: Joi.number()
          .integer()
          .min(60)
          .max(86_400)
          .default(900),
        BORROW_LIMIT: Joi.number().integer().min(1).max(50).default(5),
        BORROW_DAYS: Joi.number().integer().min(1).max(365).default(7),
        RESERVATION_READY_HOURS: Joi.number()
          .integer()
          .min(1)
          .max(720)
          .default(24),
        UPLOADS_DIR: Joi.string().allow('').optional(),
        RAILWAY_VOLUME_MOUNT_PATH: Joi.string().allow('').optional(),
      }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60_000,
        limit: 100,
      },
    ]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        createDatabaseOptions(
          configService.getOrThrow<string>('DATABASE_URL'),
          configService.get<boolean>('DB_SSL', false),
        ),
    }),
    CacheModule,
    UsersModule,
    AuthModule,
    CategoriesModule,
    BooksModule,
    ReservationsModule,
    BorrowsModule,
    NotificationsModule,
    DashboardModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
