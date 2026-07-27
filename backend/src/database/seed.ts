import 'dotenv/config';
import { hash } from 'bcrypt';
import { DeepPartial, Repository } from 'typeorm';
import { Book } from '../books/entities/book.entity';
import { BorrowTransaction } from '../borrows/entities/borrow-transaction.entity';
import { Category } from '../categories/entities/category.entity';
import {
  BorrowStatus,
  NotificationType,
  ReservationStatus,
  Role,
} from '../common/enums';
import { Notification } from '../notifications/entities/notification.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { User } from '../users/entities/user.entity';
import dataSource from './data-source';

const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1_000;

function requireEnvironmentValue(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required to run the development seed`);
  }

  return value;
}

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_IN_MILLISECONDS);
}

async function upsertUser(
  repository: Repository<User>,
  email: string,
  values: DeepPartial<User>,
): Promise<User> {
  const existingUser = await repository.findOneBy({ email });
  return repository.save(
    repository.create({ ...existingUser, ...values, email }),
  );
}

async function upsertCategory(
  repository: Repository<Category>,
  name: string,
  description: string,
): Promise<Category> {
  const existingCategory = await repository.findOneBy({ name });
  return repository.save(
    repository.create({ ...existingCategory, name, description }),
  );
}

async function upsertBook(
  repository: Repository<Book>,
  isbn: string,
  values: DeepPartial<Book>,
): Promise<Book> {
  const existingBook = await repository.findOneBy({ isbn });
  return repository.save(
    repository.create({ ...existingBook, ...values, isbn }),
  );
}

async function seed(): Promise<void> {
  await dataSource.initialize();

  const userRepository = dataSource.getRepository(User);
  const categoryRepository = dataSource.getRepository(Category);
  const bookRepository = dataSource.getRepository(Book);
  const borrowRepository = dataSource.getRepository(BorrowTransaction);
  const reservationRepository = dataSource.getRepository(Reservation);
  const notificationRepository = dataSource.getRepository(Notification);

  const adminPassword = await hash(
    requireEnvironmentValue('SEED_ADMIN_PASSWORD'),
    12,
  );
  const userPassword = await hash(
    requireEnvironmentValue('SEED_USER_PASSWORD'),
    12,
  );

  const admin = await upsertUser(userRepository, 'admin@example.com', {
    name: 'ผู้ดูแลระบบ',
    username: 'admin',
    password: adminPassword,
    role: Role.ADMIN,
    isActive: true,
  });
  const user = await upsertUser(userRepository, 'user@example.com', {
    name: 'Library Member',
    username: 'user',
    password: userPassword,
    role: Role.USER,
    isActive: true,
  });

  const categoryDefinitions = [
    ['นิยาย', 'นวนิยายและวรรณกรรมเรื่องแต่ง'],
    ['วิทยาศาสตร์', 'วิทยาศาสตร์ธรรมชาติและวิทยาศาสตร์ประยุกต์'],
    ['เทคโนโลยี', 'คอมพิวเตอร์ ซอฟต์แวร์ และวิศวกรรม'],
    ['ประวัติศาสตร์', 'ประวัติศาสตร์โลกและภูมิภาค'],
    ['ชีวประวัติ', 'ชีวประวัติและบันทึกความทรงจำ'],
    ['ธุรกิจ', 'ธุรกิจ การเงิน และการจัดการ'],
    ['พัฒนาตนเอง', 'การพัฒนาตนเองและทักษะชีวิต'],
    ['หนังสือเด็ก', 'หนังสือสำหรับเด็กและเยาวชน'],
  ] as const;

  const categories = new Map<string, Category>();
  for (const [name, description] of categoryDefinitions) {
    categories.set(
      name,
      await upsertCategory(categoryRepository, name, description),
    );
  }

  const bookDefinitions = [
    ['9780000000001', 'ห้องสมุดอันเงียบสงบ', 'Nora Fields', 'นิยาย'],
    ['9780000000002', 'การเดินทางสู่แดนเหนือ', 'Maya Brooks', 'นิยาย'],
    ['9780000000003', 'หลักการฟิสิกส์', 'Daniel Stone', 'วิทยาศาสตร์'],
    ['9780000000004', 'โลกที่มีชีวิต', 'Alice Green', 'วิทยาศาสตร์'],
    ['9780000000005', 'พื้นฐานไทป์สคริปต์', 'Evan Cole', 'เทคโนโลยี'],
    ['9780000000006', 'สถาปัตยกรรมเว็บสมัยใหม่', 'Rina Park', 'เทคโนโลยี'],
    ['9780000000007', 'การออกแบบฐานข้อมูล', 'Samuel Reed', 'เทคโนโลยี'],
    ['9780000000008', 'ประวัติศาสตร์โลกฉบับย่อ', 'Helen West', 'ประวัติศาสตร์'],
    ['9780000000009', 'อารยธรรมโบราณ', 'Owen Hart', 'ประวัติศาสตร์'],
    ['9780000000010', 'ชีวิตนักวิทยาศาสตร์', 'Clara Young', 'ชีวประวัติ'],
    ['9780000000011', 'สร้างทีมให้แข็งแกร่ง', 'James Hill', 'ธุรกิจ'],
    ['9780000000012', 'การเงินภาคปฏิบัติ', 'Lena Adams', 'ธุรกิจ'],
    ['9780000000013', 'เรียนรู้อย่างมีสมาธิ', 'Peter Long', 'พัฒนาตนเอง'],
    ['9780000000014', 'นิสัยเล็ก ๆ ที่เปลี่ยนชีวิต', 'Nina Ford', 'พัฒนาตนเอง'],
    ['9780000000015', 'นิทานก่อนนอน', 'Emma King', 'หนังสือเด็ก'],
  ] as const;

  const books: Book[] = [];
  for (const [isbn, title, author, categoryName] of bookDefinitions) {
    const category = categories.get(categoryName);
    if (!category) {
      throw new Error(`Seed category not found: ${categoryName}`);
    }

    books.push(
      await upsertBook(bookRepository, isbn, {
        title,
        author,
        categoryId: category.id,
        description: `Development seed book: ${title}`,
        publisher: 'Codex Library Press',
        totalQuantity: 3,
        availableQuantity: 2,
        borrowCount: 1,
      }),
    );
  }

  const borrowDefinitions: Array<DeepPartial<BorrowTransaction>> = [
    {
      status: BorrowStatus.PENDING,
      requestedAt: daysFromNow(-1),
      remark: 'SEED:PENDING',
    },
    {
      status: BorrowStatus.BORROWED,
      requestedAt: daysFromNow(-5),
      borrowDate: daysFromNow(-4),
      dueDate: daysFromNow(3),
      remark: 'SEED:BORROWED',
    },
    {
      status: BorrowStatus.RETURNED,
      requestedAt: daysFromNow(-20),
      borrowDate: daysFromNow(-19),
      dueDate: daysFromNow(-12),
      returnDate: daysFromNow(-7),
      remark: 'SEED:RETURNED',
    },
    {
      status: BorrowStatus.REJECTED,
      requestedAt: daysFromNow(-3),
      remark: 'SEED:REJECTED',
    },
    {
      status: BorrowStatus.OVERDUE,
      requestedAt: daysFromNow(-25),
      borrowDate: daysFromNow(-24),
      dueDate: daysFromNow(-17),
      remark: 'SEED:OVERDUE',
    },
  ];

  for (const [index, definition] of borrowDefinitions.entries()) {
    const remark = definition.remark;
    if (typeof remark !== 'string') {
      throw new Error('Seed borrow remark is required');
    }

    const existingBorrow = await borrowRepository.findOneBy({ remark });
    await borrowRepository.save(
      borrowRepository.create({
        ...existingBorrow,
        ...definition,
        userId: user.id,
        bookId: books[index].id,
        adminId: definition.status === BorrowStatus.PENDING ? null : admin.id,
      }),
    );
  }

  const reservationDefinitions: Array<DeepPartial<Reservation>> = [
    {
      status: ReservationStatus.WAITING,
      reservedAt: daysFromNow(-2),
    },
    {
      status: ReservationStatus.READY,
      reservedAt: daysFromNow(-3),
      readyAt: daysFromNow(-1),
      expiresAt: daysFromNow(1),
    },
    {
      status: ReservationStatus.COMPLETED,
      reservedAt: daysFromNow(-10),
      readyAt: daysFromNow(-8),
      expiresAt: daysFromNow(-6),
    },
    {
      status: ReservationStatus.CANCELLED,
      reservedAt: daysFromNow(-4),
      cancelledReason: 'Development seed cancellation',
    },
    {
      status: ReservationStatus.EXPIRED,
      reservedAt: daysFromNow(-12),
      readyAt: daysFromNow(-10),
      expiresAt: daysFromNow(-8),
    },
  ];

  for (const [index, definition] of reservationDefinitions.entries()) {
    const status = definition.status;
    if (!status) {
      throw new Error('Seed reservation status is required');
    }

    const bookId = books[index + 5].id;
    const existingReservation = await reservationRepository.findOneBy({
      userId: user.id,
      bookId,
      status,
    });
    await reservationRepository.save(
      reservationRepository.create({
        ...existingReservation,
        ...definition,
        userId: user.id,
        bookId,
      }),
    );
  }

  const notificationTitle = 'Welcome to the library';
  const existingNotification = await notificationRepository.findOneBy({
    userId: user.id,
    title: notificationTitle,
  });
  await notificationRepository.save(
    notificationRepository.create({
      ...existingNotification,
      userId: user.id,
      title: notificationTitle,
      message: 'Your development account is ready.',
      type: NotificationType.GENERAL,
      isRead: false,
    }),
  );

  console.log('Development seed completed.');
}

seed()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error(`Development seed failed: ${message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  });
