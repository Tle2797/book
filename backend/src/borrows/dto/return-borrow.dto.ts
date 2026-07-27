import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReturnBorrowDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsOptional()
  @IsString({ message: 'หมายเหตุต้องเป็นข้อความ' })
  @MaxLength(1_000, { message: 'หมายเหตุต้องไม่เกิน 1,000 ตัวอักษร' })
  remark?: string;

  @IsOptional()
  @IsBoolean({ message: 'สถานะชำรุดต้องเป็น true หรือ false' })
  isDamaged = false;

  @IsOptional()
  @IsBoolean({ message: 'สถานะสูญหายต้องเป็น true หรือ false' })
  isLost = false;
}
