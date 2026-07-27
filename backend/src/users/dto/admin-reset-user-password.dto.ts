import { IsString, MaxLength, MinLength } from 'class-validator';

export class AdminResetUserPasswordDto {
  @IsString()
  @MinLength(6, { message: 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร' })
  @MaxLength(72)
  newPassword!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(72)
  confirmPassword!: string;
}
