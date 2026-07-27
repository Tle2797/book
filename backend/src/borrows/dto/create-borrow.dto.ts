import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class CreateBorrowDto {
  @Type(() => Number)
  @IsInt({ message: 'รหัสหนังสือต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'รหัสหนังสือไม่ถูกต้อง' })
  bookId!: number;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'หมายเหตุต้องเป็นข้อความ' })
  @MaxLength(1_000, { message: 'หมายเหตุต้องไม่เกิน 1,000 ตัวอักษร' })
  remark?: string;
}
