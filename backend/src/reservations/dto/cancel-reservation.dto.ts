import { Transform, TransformFnParams } from 'class-transformer';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelReservationDto {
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
