import { Transform, TransformFnParams } from 'class-transformer';
import { IsEmail, Matches, MaxLength } from 'class-validator';

export class VerifyPasswordResetOtpDto {
  @Transform(({ value }: TransformFnParams) =>
    typeof (value as unknown) === 'string'
      ? (value as string).trim().toLowerCase()
      : (value as unknown),
  )
  @IsEmail({}, { message: 'รูปแบบอีเมลไม่ถูกต้อง' })
  @MaxLength(255)
  email!: string;

  @Transform(({ value }: TransformFnParams) =>
    typeof (value as unknown) === 'string'
      ? (value as string).trim()
      : (value as unknown),
  )
  @Matches(/^\d{6}$/, { message: 'รหัส OTP ต้องเป็นตัวเลข 6 หลัก' })
  otp!: string;
}
