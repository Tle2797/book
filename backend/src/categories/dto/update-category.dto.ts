import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateCategoryDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'ชื่อหมวดหมู่ต้องเป็นข้อความ' })
  @MinLength(2, { message: 'ชื่อหมวดหมู่ต้องมีอย่างน้อย 2 ตัวอักษร' })
  @MaxLength(100, { message: 'ชื่อหมวดหมู่ต้องไม่เกิน 100 ตัวอักษร' })
  name?: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'คำอธิบายต้องเป็นข้อความ' })
  @MaxLength(1_000, { message: 'คำอธิบายต้องไม่เกิน 1,000 ตัวอักษร' })
  description?: string;
}
