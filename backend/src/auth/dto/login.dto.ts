import { Transform, TransformFnParams } from 'class-transformer';
import { IsString, Length, MaxLength, MinLength } from 'class-validator';

function normalizeUsername(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

export class LoginDto {
  @Transform((params: TransformFnParams): unknown =>
    normalizeUsername(params.value as unknown),
  )
  @IsString()
  @Length(3, 30)
  username!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(72)
  password!: string;
}
