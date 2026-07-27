import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcrypt';
import { createHash } from 'crypto';
import { CacheService } from '../cache/cache.service';
import { Role } from '../common/enums';
import { MailService } from '../mail/mail.service';
import { User } from '../users/entities/user.entity';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

type UsersServiceMock = jest.Mocked<
  Pick<
    UsersService,
    | 'findByEmail'
    | 'findByUsername'
    | 'findByUsernameWithPassword'
    | 'create'
    | 'updatePassword'
  >
>;
type JwtServiceMock = jest.Mocked<Pick<JwtService, 'signAsync'>>;
type ConfigServiceMock = jest.Mocked<Pick<ConfigService, 'get'>>;
type CacheServiceMock = jest.Mocked<
  Pick<CacheService, 'setRaw' | 'getRaw' | 'getAndDeleteRaw' | 'delete'>
>;
type MailServiceMock = jest.Mocked<Pick<MailService, 'sendPasswordResetOtp'>>;

function createUser(overrides: Partial<User> = {}): User {
  const now = new Date('2026-01-01T00:00:00.000Z');

  return {
    id: 1,
    name: 'Library Member',
    username: 'member',
    email: 'member@example.com',
    password: '$2b$12$existingHash',
    phone: null,
    profileImage: null,
    role: Role.USER,
    isActive: true,
    borrows: [],
    administeredBorrows: [],
    reservations: [],
    notifications: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let usersService: UsersServiceMock;
  let jwtService: JwtServiceMock;
  let cacheService: CacheServiceMock;
  let mailService: MailServiceMock;

  beforeEach(() => {
    usersService = {
      findByEmail: jest.fn(),
      findByUsername: jest.fn(),
      findByUsernameWithPassword: jest.fn(),
      create: jest.fn(),
      updatePassword: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn(),
    };
    const configService: ConfigServiceMock = {
      get: jest.fn((key: string, fallback?: unknown) => {
        if (key === 'JWT_EXPIRES_IN') return '1d';
        if (key === 'PASSWORD_RESET_OTP_EXPIRES_SECONDS') return 60;
        if (key === 'PASSWORD_RESET_EXPIRES_SECONDS') return 900;
        if (key === 'FRONTEND_URL') return 'http://localhost:3000';
        return fallback;
      }),
    };
    cacheService = {
      setRaw: jest.fn(),
      getRaw: jest.fn(),
      getAndDeleteRaw: jest.fn(),
      delete: jest.fn(),
    };
    mailService = {
      sendPasswordResetOtp: jest.fn(),
    };

    service = new AuthService(
      usersService as unknown as UsersService,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
      cacheService as unknown as CacheService,
      mailService as unknown as MailService,
    );
  });

  it('hashes the password and never returns it after registration', async () => {
    usersService.findByEmail.mockResolvedValue(null);
    usersService.findByUsername.mockResolvedValue(null);
    usersService.create.mockImplementation((input) =>
      Promise.resolve(
        createUser({
          name: input.name,
          username: input.username,
          email: input.email,
          password: input.password,
        }),
      ),
    );

    const response = await service.register({
      name: 'New Member',
      username: 'new_member',
      email: 'new@example.com',
      password: 'StrongPass1!',
      confirmPassword: 'StrongPass1!',
    });

    const createInput = usersService.create.mock.calls[0][0];
    expect(createInput.password).not.toBe('StrongPass1!');
    await expect(compare('StrongPass1!', createInput.password)).resolves.toBe(
      true,
    );
    expect('password' in response.user).toBe(false);
  });

  it('rejects registration when confirmation does not match', async () => {
    await expect(
      service.register({
        name: 'New Member',
        username: 'new_member',
        email: 'new@example.com',
        password: 'StrongPass1!',
        confirmPassword: 'DifferentPass1!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('returns a JWT and safe user data after a valid login', async () => {
    const password = 'StrongPass1!';
    usersService.findByUsernameWithPassword.mockResolvedValue(
      createUser({ password: await hash(password, 4) }),
    );
    jwtService.signAsync.mockResolvedValue('signed.jwt.token');

    const response = await service.login({
      username: 'member',
      password,
    });

    expect(response.accessToken).toBe('signed.jwt.token');
    expect(response.tokenType).toBe('Bearer');
    expect(response.expiresIn).toBe('1d');
    expect('password' in response.user).toBe(false);
  });

  it('uses a generic error for an invalid login', async () => {
    usersService.findByUsernameWithPassword.mockResolvedValue(null);

    await expect(
      service.login({
        username: 'missing',
        password: 'WrongPass1!',
      }),
    ).rejects.toMatchObject({
      message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
    });
  });

  it('does not allow an inactive user to login', async () => {
    usersService.findByUsernameWithPassword.mockResolvedValue(
      createUser({
        password: await hash('StrongPass1!', 4),
        isActive: false,
      }),
    );

    await expect(
      service.login({
        username: 'member',
        password: 'StrongPass1!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('uses a generic forgot-password response for an unknown email', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    const response = await service.forgotPassword({
      email: 'missing@example.com',
    });

    expect(response.message).toContain('หากอีเมลนี้มีบัญชีอยู่');
    expect(cacheService.setRaw).not.toHaveBeenCalled();
    expect(mailService.sendPasswordResetOtp).not.toHaveBeenCalled();
  });

  it('sends a six-digit OTP for an active account', async () => {
    usersService.findByEmail.mockResolvedValue(createUser());
    cacheService.setRaw.mockResolvedValue(true);
    mailService.sendPasswordResetOtp.mockResolvedValue(true);

    await service.forgotPassword({ email: 'member@example.com' });

    expect(mailService.sendPasswordResetOtp).toHaveBeenCalledWith(
      'member@example.com',
      expect.stringMatching(/^\d{6}$/),
      1,
    );
  });

  it('verifies an OTP and returns a one-time reset token', async () => {
    const email = 'member@example.com';
    const otp = '123456';
    const otpHash = createHash('sha256')
      .update(`${email}:${otp}`)
      .digest('hex');
    cacheService.getRaw.mockResolvedValue(
      JSON.stringify({
        userId: 1,
        otpHash,
        attempts: 0,
        expiresAt: Date.now() + 60_000,
      }),
    );
    cacheService.setRaw.mockResolvedValue(true);

    const response = await service.verifyPasswordResetOtp({ email, otp });

    expect(response.resetToken).toMatch(/^[a-f0-9]{64}$/);
    expect(cacheService.delete).toHaveBeenCalled();
    expect(cacheService.setRaw).toHaveBeenCalledWith(
      expect.stringMatching(/^password-reset:/),
      JSON.stringify({ userId: 1 }),
      900,
    );
  });

  it('rejects an expired reset token', async () => {
    cacheService.getAndDeleteRaw.mockResolvedValue(null);

    await expect(
      service.resetPassword({
        token: 'a'.repeat(64),
        newPassword: 'NewPass123!',
        confirmPassword: 'NewPass123!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(usersService.updatePassword).not.toHaveBeenCalled();
  });

  it('consumes a reset token once and updates the password', async () => {
    cacheService.getAndDeleteRaw
      .mockResolvedValueOnce(JSON.stringify({ userId: 1 }))
      .mockResolvedValueOnce(null);

    await expect(
      service.resetPassword({
        token: 'b'.repeat(64),
        newPassword: 'NewPass123!',
        confirmPassword: 'NewPass123!',
      }),
    ).resolves.toEqual({ message: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว' });
    expect(usersService.updatePassword).toHaveBeenCalledWith(1, 'NewPass123!');

    await expect(
      service.resetPassword({
        token: 'b'.repeat(64),
        newPassword: 'OtherPass123!',
        confirmPassword: 'OtherPass123!',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
