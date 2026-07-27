import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { CacheService } from '../cache/cache.service';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyPasswordResetOtpDto } from './dto/verify-password-reset-otp.dto';
import { LoginResponse, RegisterResponse } from './types/auth-response.type';
import { AuthenticatedUser } from './types/authenticated-user.type';
import { JwtPayload } from './types/jwt-payload.type';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly cacheService: CacheService,
    private readonly mailService: MailService,
  ) {}

  async register(dto: RegisterDto): Promise<RegisterResponse> {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
    }

    const [existingUsername, existingEmail] = await Promise.all([
      this.usersService.findByUsername(dto.username),
      this.usersService.findByEmail(dto.email),
    ]);
    if (existingUsername || existingEmail) {
      throw new ConflictException('ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้งานแล้ว');
    }

    const passwordHash = await hash(dto.password, 12);
    const user = await this.usersService.create({
      name: dto.name,
      username: dto.username,
      email: dto.email,
      password: passwordHash,
      phone: dto.phone,
    });

    return {
      message: 'สมัครสมาชิกสำเร็จ',
      user: this.toAuthenticatedUser(user),
    };
  }

  async forgotPassword(
    dto: ForgotPasswordDto,
  ): Promise<{ message: string; expiresIn: number }> {
    const ttl = this.configService.get<number>(
      'PASSWORD_RESET_OTP_EXPIRES_SECONDS',
      60,
    );
    const genericResponse = {
      message: 'หากอีเมลนี้มีบัญชีอยู่ ระบบจะส่งรหัส OTP ให้',
      expiresIn: ttl,
    };
    const user = await this.usersService.findByEmail(dto.email);
    if (!user?.isActive) return genericResponse;

    const otp = randomInt(100_000, 1_000_000).toString();
    const key = this.passwordResetOtpKey(dto.email);
    const expiresAt = Date.now() + ttl * 1_000;
    const stored = await this.cacheService.setRaw(
      key,
      JSON.stringify({
        userId: user.id,
        otpHash: this.hashOtp(dto.email, otp),
        attempts: 0,
        expiresAt,
      }),
      ttl,
    );
    if (!stored) return genericResponse;

    const sent = await this.mailService.sendPasswordResetOtp(
      user.email,
      otp,
      Math.max(1, Math.ceil(ttl / 60)),
    );
    if (!sent) await this.cacheService.delete(key);
    return genericResponse;
  }

  async verifyPasswordResetOtp(
    dto: VerifyPasswordResetOtpDto,
  ): Promise<{ resetToken: string }> {
    const key = this.passwordResetOtpKey(dto.email);
    const stored = await this.cacheService.getRaw(key);
    if (!stored) {
      throw new BadRequestException('รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว');
    }

    let value: {
      userId?: unknown;
      otpHash?: unknown;
      attempts?: unknown;
      expiresAt?: unknown;
    };
    try {
      value = JSON.parse(stored) as typeof value;
    } catch {
      await this.cacheService.delete(key);
      throw new BadRequestException('รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว');
    }

    if (
      typeof value.userId !== 'number' ||
      typeof value.otpHash !== 'string' ||
      typeof value.attempts !== 'number' ||
      typeof value.expiresAt !== 'number' ||
      value.expiresAt <= Date.now()
    ) {
      await this.cacheService.delete(key);
      throw new BadRequestException('รหัส OTP ไม่ถูกต้องหรือหมดอายุแล้ว');
    }

    const submittedHash = this.hashOtp(dto.email, dto.otp);
    const valid =
      value.otpHash.length === submittedHash.length &&
      timingSafeEqual(
        Buffer.from(value.otpHash, 'hex'),
        Buffer.from(submittedHash, 'hex'),
      );
    if (!valid) {
      const attempts = value.attempts + 1;
      if (attempts >= 5) {
        await this.cacheService.delete(key);
        throw new BadRequestException(
          'กรอกรหัส OTP ผิดเกินจำนวนที่กำหนด กรุณาขอรหัสใหม่',
        );
      }
      const remainingTtl = Math.max(
        1,
        Math.ceil((value.expiresAt - Date.now()) / 1_000),
      );
      await this.cacheService.setRaw(
        key,
        JSON.stringify({ ...value, attempts }),
        remainingTtl,
      );
      throw new BadRequestException(
        `รหัส OTP ไม่ถูกต้อง เหลือโอกาสอีก ${5 - attempts} ครั้ง`,
      );
    }

    await this.cacheService.delete(key);
    const resetToken = randomBytes(32).toString('hex');
    const ttl = this.configService.get<number>(
      'PASSWORD_RESET_EXPIRES_SECONDS',
      900,
    );
    const tokenStored = await this.cacheService.setRaw(
      `password-reset:${this.hashResetToken(resetToken)}`,
      JSON.stringify({ userId: value.userId }),
      ttl,
    );
    if (!tokenStored) {
      throw new BadRequestException(
        'ไม่สามารถยืนยัน OTP ได้ในขณะนี้ กรุณาลองใหม่',
      );
    }
    return { resetToken };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
    }
    const key = `password-reset:${this.hashResetToken(dto.token)}`;
    const stored = await this.cacheService.getAndDeleteRaw(key);
    if (!stored) {
      throw new BadRequestException(
        'ลิงก์ตั้งรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว',
      );
    }
    let value: { userId?: unknown };
    try {
      value = JSON.parse(stored) as { userId?: unknown };
    } catch {
      throw new BadRequestException(
        'ลิงก์ตั้งรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว',
      );
    }
    if (typeof value.userId !== 'number') {
      throw new BadRequestException(
        'ลิงก์ตั้งรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว',
      );
    }
    await this.usersService.updatePassword(value.userId, dto.newPassword);
    return { message: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว' };
  }

  private hashResetToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private passwordResetOtpKey(email: string): string {
    return `password-reset-otp:${createHash('sha256')
      .update(email)
      .digest('hex')}`;
  }

  private hashOtp(email: string, otp: string): string {
    return createHash('sha256').update(`${email}:${otp}`).digest('hex');
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const user = await this.usersService.findByUsernameWithPassword(
      dto.username,
    );
    const passwordMatches = user
      ? await compare(dto.password, user.password)
      : false;

    if (!user || !passwordMatches || !user.isActive) {
      throw new UnauthorizedException('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    }

    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
    };
    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      tokenType: 'Bearer',
      expiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '1d') ?? '1d',
      user: this.toAuthenticatedUser(user),
    };
  }

  toAuthenticatedUser(user: AuthenticatedUser): AuthenticatedUser {
    return {
      id: user.id,
      name: user.name,
      username: user.username,
      email: user.email,
      phone: user.phone,
      profileImage: user.profileImage,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
