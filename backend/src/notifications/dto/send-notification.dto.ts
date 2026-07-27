import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { NotificationType } from '../../common/enums';

export class SendNotificationDto {
  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'รหัสผู้ใช้ต้องเป็นจำนวนเต็ม' })
  @Min(1)
  userId?: number;

  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(2_000)
  message!: string;

  @IsOptional()
  @IsEnum(NotificationType)
  type: NotificationType = NotificationType.GENERAL;
}
