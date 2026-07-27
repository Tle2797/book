import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository, SelectQueryBuilder } from 'typeorm';
import { CACHE_KEYS, CACHE_TTL } from '../cache/cache.constants';
import { generateBookDetailKey } from '../cache/cache-key.util';
import { CacheService } from '../cache/cache.service';
import { Category } from '../categories/entities/category.entity';
import { UploadsService } from '../uploads/uploads.service';
import { BookAvailability, BookQueryDto, BookSort } from './dto/book-query.dto';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { Book } from './entities/book.entity';
import {
  BookResponse,
  DeleteBookResponse,
  PaginatedBooksResponse,
} from './types/book-response.type';

function isDatabaseConstraintError(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const driverError = error.driverError as { code?: string };
  return driverError.code === '23503' || driverError.code === '23505';
}

@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly uploadsService: UploadsService,
    private readonly cacheService: CacheService,
  ) {}

  async findAll(query: BookQueryDto): Promise<PaginatedBooksResponse> {
    const cacheKey = this.cacheService.generateBookListKey(query);
    const cached =
      await this.cacheService.get<PaginatedBooksResponse>(cacheKey);
    if (cached) return cached;
    const builder = this.baseQuery();

    if (query.search) {
      builder.andWhere(
        '(book.title ILIKE :search OR book.author ILIKE :search OR book.isbn ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    if (query.categoryId) {
      builder.andWhere('book.categoryId = :categoryId', {
        categoryId: query.categoryId,
      });
    }

    if (query.availableOnly) {
      builder.andWhere('book.availableQuantity > 0');
    }

    if (query.availability === BookAvailability.AVAILABLE) {
      builder.andWhere('book.availableQuantity > 0');
    } else if (query.availability === BookAvailability.UNAVAILABLE) {
      builder.andWhere('book.availableQuantity = 0');
    }

    this.applySort(builder, query.sort);

    const [books, total] = await builder
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    const response = {
      data: books.map((book) => this.toResponse(book)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
    await this.cacheService.set(cacheKey, response, CACHE_TTL.BOOK_LIST);
    return response;
  }

  async findPopular(): Promise<BookResponse[]> {
    const cached = await this.cacheService.get<BookResponse[]>(
      CACHE_KEYS.POPULAR_BOOKS,
    );
    if (cached) return cached;
    const books = await this.baseQuery()
      .orderBy('book.borrowCount', 'DESC')
      .addOrderBy('book.title', 'ASC')
      .take(10)
      .getMany();

    const response = books.map((book) => this.toResponse(book));
    await this.cacheService.set(
      CACHE_KEYS.POPULAR_BOOKS,
      response,
      CACHE_TTL.POPULAR_BOOKS,
    );
    return response;
  }

  async findOne(id: number): Promise<BookResponse> {
    const cacheKey = generateBookDetailKey(id);
    const cached = await this.cacheService.get<BookResponse>(cacheKey);
    if (cached) return cached;
    const response = this.toResponse(await this.findOneEntity(id));
    await this.cacheService.set(cacheKey, response, CACHE_TTL.BOOK_DETAIL);
    return response;
  }

  async create(dto: CreateBookDto): Promise<BookResponse> {
    await this.ensureCategoryExists(dto.categoryId);
    await this.ensureIsbnAvailable(dto.isbn);

    try {
      const saved = await this.bookRepository.save(
        this.bookRepository.create({
          title: dto.title,
          author: dto.author,
          isbn: dto.isbn,
          publisher: dto.publisher || null,
          description: dto.description || null,
          totalQuantity: dto.totalQuantity,
          availableQuantity: dto.totalQuantity,
          categoryId: dto.categoryId,
        }),
      );
      await this.cacheService.invalidateBookCache(saved.id);
      return this.findOne(saved.id);
    } catch (error: unknown) {
      if (isDatabaseConstraintError(error)) {
        throw new ConflictException('ISBN นี้ถูกใช้งานแล้ว');
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateBookDto): Promise<BookResponse> {
    const book = await this.findOneEntity(id);

    if (dto.categoryId !== undefined && dto.categoryId !== book.categoryId) {
      await this.ensureCategoryExists(dto.categoryId);
    }
    if (dto.isbn !== undefined && dto.isbn !== book.isbn) {
      await this.ensureIsbnAvailable(dto.isbn, id);
    }

    if (dto.totalQuantity !== undefined) {
      const borrowedQuantity = book.totalQuantity - book.availableQuantity;
      if (dto.totalQuantity < borrowedQuantity) {
        throw new BadRequestException(
          `ลดจำนวนทั้งหมดต่ำกว่า ${borrowedQuantity} ไม่ได้ เพราะมีหนังสือถูกยืมอยู่`,
        );
      }
      book.totalQuantity = dto.totalQuantity;
      book.availableQuantity = dto.totalQuantity - borrowedQuantity;
    }

    book.title = dto.title ?? book.title;
    book.author = dto.author ?? book.author;
    book.isbn = dto.isbn ?? book.isbn;
    book.categoryId = dto.categoryId ?? book.categoryId;
    if (dto.publisher !== undefined) {
      book.publisher = dto.publisher || null;
    }
    if (dto.description !== undefined) {
      book.description = dto.description || null;
    }

    try {
      await this.bookRepository.save(book);
      await this.cacheService.invalidateBookCache(id);
      return this.findOne(id);
    } catch (error: unknown) {
      if (isDatabaseConstraintError(error)) {
        throw new ConflictException(
          'ไม่สามารถบันทึกหนังสือได้ กรุณาตรวจสอบ ISBN',
        );
      }
      throw error;
    }
  }

  async remove(id: number): Promise<DeleteBookResponse> {
    const book = await this.findOneEntity(id);
    const oldCoverImage = book.coverImage;

    try {
      await this.bookRepository.remove(book);
    } catch (error: unknown) {
      if (isDatabaseConstraintError(error)) {
        throw new ConflictException(
          'ไม่สามารถลบหนังสือที่มีประวัติการยืมหรือการจองได้',
        );
      }
      throw error;
    }

    await this.uploadsService.deletePublicFile(oldCoverImage);
    await this.cacheService.invalidateBookCache(id);
    return { message: 'ลบหนังสือเรียบร้อยแล้ว' };
  }

  async updateCover(
    id: number,
    file: Express.Multer.File,
  ): Promise<BookResponse> {
    const book = await this.findOneEntity(id);
    const oldCoverImage = book.coverImage;
    const newCoverImage = await this.uploadsService.validateAndGetPublicPath(
      file,
      'books',
    );

    book.coverImage = newCoverImage;
    try {
      await this.bookRepository.save(book);
    } catch (error: unknown) {
      await this.uploadsService.deleteUploadedFile(file);
      throw error;
    }

    await this.uploadsService.deletePublicFile(oldCoverImage);
    await this.cacheService.invalidateBookCache(id);
    return this.findOne(id);
  }

  async removeCover(id: number): Promise<BookResponse> {
    const book = await this.findOneEntity(id);
    const oldCoverImage = book.coverImage;

    if (!oldCoverImage) {
      return this.toResponse(book);
    }

    book.coverImage = null;
    await this.bookRepository.save(book);
    await this.uploadsService.deletePublicFile(oldCoverImage);
    await this.cacheService.invalidateBookCache(id);
    return this.findOne(id);
  }

  private baseQuery(): SelectQueryBuilder<Book> {
    return this.bookRepository
      .createQueryBuilder('book')
      .leftJoinAndSelect('book.category', 'category');
  }

  private applySort(builder: SelectQueryBuilder<Book>, sort: BookSort): void {
    if (sort === BookSort.TITLE) {
      builder.orderBy('book.title', 'ASC');
      return;
    }
    if (sort === BookSort.POPULAR) {
      builder
        .orderBy('book.borrowCount', 'DESC')
        .addOrderBy('book.title', 'ASC');
      return;
    }
    builder.orderBy('book.createdAt', 'DESC');
  }

  private async findOneEntity(id: number): Promise<Book> {
    const book = await this.baseQuery().where('book.id = :id', { id }).getOne();
    if (!book) {
      throw new NotFoundException('ไม่พบหนังสือที่ต้องการ');
    }
    return book;
  }

  private async ensureCategoryExists(categoryId: number): Promise<void> {
    if (!(await this.categoryRepository.existsBy({ id: categoryId }))) {
      throw new BadRequestException('ไม่พบหมวดหมู่ที่เลือก');
    }
  }

  private async ensureIsbnAvailable(
    isbn: string,
    excludedId?: number,
  ): Promise<void> {
    const builder = this.bookRepository
      .createQueryBuilder('book')
      .where('book.isbn = :isbn', { isbn });

    if (excludedId !== undefined) {
      builder.andWhere('book.id != :excludedId', { excludedId });
    }

    if (await builder.getOne()) {
      throw new ConflictException('ISBN นี้ถูกใช้งานแล้ว');
    }
  }

  private toResponse(book: Book): BookResponse {
    return {
      id: book.id,
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      publisher: book.publisher,
      description: book.description,
      coverImage: book.coverImage,
      totalQuantity: book.totalQuantity,
      availableQuantity: book.availableQuantity,
      borrowCount: book.borrowCount,
      activeReservationCount: Number(book.activeReservationCount ?? 0),
      categoryId: book.categoryId,
      category: {
        id: book.category.id,
        name: book.category.name,
      },
      createdAt: book.createdAt,
      updatedAt: book.updatedAt,
    };
  }
}
