import { Transform, TransformFnParams } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ReservationStatus } from '../../common/enums';

export class UpdateReservationStatusDto {
  @IsEnum(ReservationStatus, { message: 'สถานะการจองไม่ถูกต้อง' })
  status!: ReservationStatus;

  @Transform(({ value }: TransformFnParams) =>
    typeof (value as unknown) === 'string'
      ? (value as string).trim()
      : (value as unknown),
  )
  @IsOptional()
  @IsString({ message: 'เหตุผลต้องเป็นข้อความ' })
  @MaxLength(500, { message: 'เหตุผลต้องไม่เกิน 500 ตัวอักษร' })
  reason?: string;
}
