import { IsString, MaxLength, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @MinLength(32, { message: 'Reset token ไม่ถูกต้อง' })
  @MaxLength(200)
  token!: string;

  @IsString()
  @MinLength(6, { message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' })
  @MaxLength(72)
  newPassword!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(72)
  confirmPassword!: string;
}
