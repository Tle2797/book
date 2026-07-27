import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RejectBorrowDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'เหตุผลต้องเป็นข้อความ' })
  @MinLength(3, { message: 'กรุณาระบุเหตุผลอย่างน้อย 3 ตัวอักษร' })
  @MaxLength(1_000, { message: 'เหตุผลต้องไม่เกิน 1,000 ตัวอักษร' })
  reason!: string;
}
