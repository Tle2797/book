import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class CreateReservationDto {
  @Type(() => Number)
  @IsInt({ message: 'รหัสหนังสือต้องเป็นจำนวนเต็ม' })
  @Min(1, { message: 'รหัสหนังสือต้องมากกว่า 0' })
  bookId!: number;
}
