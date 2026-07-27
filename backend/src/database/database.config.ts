import { DataSourceOptions } from 'typeorm';
import { Book } from '../books/entities/book.entity';
import { BorrowTransaction } from '../borrows/entities/borrow-transaction.entity';
import { Category } from '../categories/entities/category.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { User } from '../users/entities/user.entity';

export const databaseEntities = [
  User,
  Category,
  Book,
  BorrowTransaction,
  Reservation,
  Notification,
];

export function createDatabaseOptions(
  databaseUrl: string,
  useSsl: boolean,
): DataSourceOptions {
  return {
    type: 'postgres',
    url: databaseUrl,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    entities: databaseEntities,
    migrations: [`${__dirname}/migrations/*{.ts,.js}`],
    migrationsTableName: 'migrations',
    synchronize: false,
    migrationsRun: false,
    logging: false,
  };
}
