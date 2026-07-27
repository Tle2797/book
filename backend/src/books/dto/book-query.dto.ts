import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export enum BookSort {
  NEWEST = 'newest',
  TITLE = 'title',
  POPULAR = 'popular',
}

export enum BookAvailability {
  AVAILABLE = 'available',
  UNAVAILABLE = 'unavailable',
}

function toBoolean({ value }: TransformFnParams): unknown {
  const rawValue: unknown = value;
  if (rawValue === 'true' || rawValue === true) {
    return true;
  }
  if (rawValue === 'false' || rawValue === false) {
    return false;
  }
  return rawValue;
}

export class BookQueryDto {
  @Transform(({ value }: TransformFnParams) =>
    typeof (value as unknown) === 'string'
      ? (value as string).trim()
      : (value as unknown),
  )
  @IsOptional()
  @IsString({ message: 'คำค้นหาต้องเป็นข้อความ' })
  @MaxLength(100, { message: 'คำค้นหาต้องไม่เกิน 100 ตัวอักษร' })
  search?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'รหัสหมวดหมู่ต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'รหัสหมวดหมู่ไม่ถูกต้อง' })
  categoryId?: number;

  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean({ message: 'ตัวกรองหนังสือว่างต้องเป็น true หรือ false' })
  availableOnly?: boolean;

  @IsOptional()
  @IsEnum(BookAvailability, { message: 'สถานะหนังสือไม่ถูกต้อง' })
  availability?: BookAvailability;

  @IsOptional()
  @IsEnum(BookSort, { message: 'รูปแบบการเรียงลำดับไม่ถูกต้อง' })
  sort: BookSort = BookSort.NEWEST;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'หน้าต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'หน้าต้องเริ่มจาก 1' })
  page = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'จำนวนต่อหน้าต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'จำนวนต่อหน้าต้องไม่น้อยกว่า 1' })
  @Max(50, { message: 'จำนวนต่อหน้าต้องไม่เกิน 50' })
  limit = 12;
}
