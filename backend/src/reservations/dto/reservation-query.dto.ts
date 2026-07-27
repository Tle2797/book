import { Transform, TransformFnParams, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ReservationStatus } from '../../common/enums';

export class ReservationQueryDto {
  @IsOptional()
  @IsEnum(ReservationStatus, { message: 'สถานะการจองไม่ถูกต้อง' })
  status?: ReservationStatus;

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
  @IsInt({ message: 'หน้าต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'หน้าต้องเริ่มจาก 1' })
  page = 1;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'จำนวนต่อหน้าต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'จำนวนต่อหน้าต้องไม่น้อยกว่า 1' })
  @Max(50, { message: 'จำนวนต่อหน้าต้องไม่เกิน 50' })
  limit = 10;
}
