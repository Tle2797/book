import { Transform, TransformFnParams } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function normalizeEmail(value: unknown): unknown {
  return typeof value === 'string' ? value.trim().toLowerCase() : value;
}

function normalizeOptionalString(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const normalizedValue = value.trim();
  return normalizedValue === '' ? undefined : normalizedValue;
}

export class RegisterDto {
  @Transform((params: TransformFnParams): unknown =>
    trimString(params.value as unknown),
  )
  @IsString()
  @IsNotEmpty()
  @Length(2, 120)
  name!: string;

  @Transform((params: TransformFnParams): unknown =>
    normalizeEmail(params.value as unknown),
  )
  @IsString()
  @Length(3, 30)
  @Matches(/^[a-z0-9_]+$/, {
    message: 'ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษพิมพ์เล็ก ตัวเลข และ _',
  })
  username!: string;

  @Transform((params: TransformFnParams): unknown =>
    normalizeEmail(params.value as unknown),
  )
  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(72)
  @Matches(PASSWORD_PATTERN, {
    message: 'รหัสผ่านต้องมีตัวพิมพ์ใหญ่ ตัวพิมพ์เล็ก ตัวเลข และอักขระพิเศษ',
  })
  password!: string;

  @IsString()
  confirmPassword!: string;

  @Transform((params: TransformFnParams): unknown =>
    normalizeOptionalString(params.value as unknown),
  )
  @IsOptional()
  @IsString()
  @Matches(/^[0-9+\-()\s]{7,30}$/, {
    message: 'รูปแบบหมายเลขโทรศัพท์ไม่ถูกต้อง',
  })
  phone?: string;
}
