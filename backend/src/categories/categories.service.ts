import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Book } from '../books/entities/book.entity';
import { CACHE_KEYS, CACHE_TTL } from '../cache/cache.constants';
import { CacheService } from '../cache/cache.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';
import {
  CategoryResponse,
  DeleteCategoryResponse,
} from './types/category-response.type';

function isDatabaseConstraintError(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const driverError = error.driverError as { code?: string };
  return driverError.code === '23503' || driverError.code === '23505';
}

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,
    private readonly cacheService: CacheService,
  ) {}

  async findAll(): Promise<CategoryResponse[]> {
    const cached = await this.cacheService.get<CategoryResponse[]>(
      CACHE_KEYS.CATEGORIES,
    );
    if (cached) return cached;
    const categories = await this.categoryRepository.find({
      order: { name: 'ASC' },
    });

    const response = await Promise.all(
      categories.map(async (category) =>
        this.toResponse(
          category,
          await this.bookRepository.countBy({ categoryId: category.id }),
        ),
      ),
    );
    await this.cacheService.set(
      CACHE_KEYS.CATEGORIES,
      response,
      CACHE_TTL.CATEGORIES,
    );
    return response;
  }

  async findOneEntity(id: number): Promise<Category> {
    const category = await this.categoryRepository.findOneBy({ id });
    if (!category) {
      throw new NotFoundException('ไม่พบหมวดหมู่ที่ต้องการ');
    }

    return category;
  }

  async create(dto: CreateCategoryDto): Promise<CategoryResponse> {
    const duplicate = await this.categoryRepository
      .createQueryBuilder('category')
      .where('LOWER(category.name) = LOWER(:name)', { name: dto.name })
      .getOne();

    if (duplicate) {
      throw new ConflictException('มีชื่อหมวดหมู่นี้อยู่แล้ว');
    }

    try {
      const category = await this.categoryRepository.save(
        this.categoryRepository.create({
          name: dto.name,
          description: dto.description || null,
        }),
      );
      await this.cacheService.invalidateCategoryCache();
      return this.toResponse(category);
    } catch (error: unknown) {
      if (isDatabaseConstraintError(error)) {
        throw new ConflictException('มีชื่อหมวดหมู่นี้อยู่แล้ว');
      }
      throw error;
    }
  }

  async update(id: number, dto: UpdateCategoryDto): Promise<CategoryResponse> {
    const category = await this.findOneEntity(id);

    if (dto.name && dto.name.toLowerCase() !== category.name.toLowerCase()) {
      const duplicate = await this.categoryRepository
        .createQueryBuilder('other')
        .where('LOWER(other.name) = LOWER(:name)', { name: dto.name })
        .andWhere('other.id != :id', { id })
        .getOne();

      if (duplicate) {
        throw new ConflictException('มีชื่อหมวดหมู่นี้อยู่แล้ว');
      }
    }

    category.name = dto.name ?? category.name;
    if (dto.description !== undefined) {
      category.description = dto.description || null;
    }

    try {
      const saved = await this.categoryRepository.save(category);
      await this.cacheService.invalidateCategoryCache();
      const bookCount = await this.bookRepository.countBy({ categoryId: id });
      return this.toResponse(saved, bookCount);
    } catch (error: unknown) {
      if (isDatabaseConstraintError(error)) {
        throw new ConflictException('มีชื่อหมวดหมู่นี้อยู่แล้ว');
      }
      throw error;
    }
  }

  async remove(id: number): Promise<DeleteCategoryResponse> {
    const category = await this.findOneEntity(id);
    const bookCount = await this.bookRepository.countBy({ categoryId: id });
    if (bookCount > 0) {
      throw new ConflictException('ไม่สามารถลบหมวดหมู่ที่ยังมีหนังสืออยู่ได้');
    }

    try {
      await this.categoryRepository.remove(category);
    } catch (error: unknown) {
      if (isDatabaseConstraintError(error)) {
        throw new ConflictException(
          'ไม่สามารถลบหมวดหมู่ที่ยังมีหนังสืออยู่ได้',
        );
      }
      throw error;
    }

    await this.cacheService.invalidateCategoryCache();
    return { message: 'ลบหมวดหมู่เรียบร้อยแล้ว' };
  }

  private toResponse(category: Category, bookCount = 0): CategoryResponse {
    return {
      id: category.id,
      name: category.name,
      description: category.description,
      bookCount,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}
