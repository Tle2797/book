import { Transform, TransformFnParams } from 'class-transformer';
import { IsEmail, MaxLength } from 'class-validator';

export class ForgotPasswordDto {
  @Transform(({ value }: TransformFnParams) =>
    typeof (value as unknown) === 'string'
      ? (value as string).trim().toLowerCase()
      : (value as unknown),
  )
  @IsEmail({}, { message: 'รูปแบบอีเมลไม่ถูกต้อง' })
  @MaxLength(255)
  email!: string;
}
