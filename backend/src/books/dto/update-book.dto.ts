import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateBookDto {
  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'ชื่อหนังสือต้องเป็นข้อความ' })
  @MinLength(1, { message: 'กรุณากรอกชื่อหนังสือ' })
  @MaxLength(255, { message: 'ชื่อหนังสือต้องไม่เกิน 255 ตัวอักษร' })
  title?: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'ชื่อผู้แต่งต้องเป็นข้อความ' })
  @MinLength(1, { message: 'กรุณากรอกชื่อผู้แต่ง' })
  @MaxLength(180, { message: 'ชื่อผู้แต่งต้องไม่เกิน 180 ตัวอักษร' })
  author?: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'ISBN ต้องเป็นข้อความ' })
  @Matches(/^[0-9Xx-]{10,20}$/, {
    message: 'ISBN ต้องมี 10-20 ตัว และใช้ได้เฉพาะตัวเลข ขีด หรือ X',
  })
  isbn?: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'สำนักพิมพ์ต้องเป็นข้อความ' })
  @MaxLength(180, { message: 'สำนักพิมพ์ต้องไม่เกิน 180 ตัวอักษร' })
  publisher?: string;

  @Transform(trim)
  @IsOptional()
  @IsString({ message: 'รายละเอียดต้องเป็นข้อความ' })
  @MaxLength(5_000, { message: 'รายละเอียดต้องไม่เกิน 5,000 ตัวอักษร' })
  description?: string;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'จำนวนหนังสือต้องเป็นจำนวนเต็ม' })
  @Min(0, { message: 'จำนวนหนังสือต้องไม่น้อยกว่า 0' })
  @Max(100_000, { message: 'จำนวนหนังสือมากเกินไป' })
  totalQuantity?: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'รหัสหมวดหมู่ต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'กรุณาเลือกหมวดหมู่' })
  categoryId?: number;
}
