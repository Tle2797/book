import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

const trim = ({ value }: TransformFnParams) =>
  typeof (value as unknown) === 'string'
    ? (value as string).trim()
    : (value as unknown);

export class UpdateProfileDto {
  @Transform(trim)
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string;

  @Transform(({ value }: TransformFnParams) =>
    typeof (value as unknown) === 'string'
      ? (value as string).trim().toLowerCase()
      : (value as unknown),
  )
  @IsOptional()
  @IsEmail()
  @MaxLength(255)
  email?: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}
