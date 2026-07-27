import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { compare, hash } from 'bcrypt';
import { QueryFailedError, Repository } from 'typeorm';
import { BorrowTransaction } from '../borrows/entities/borrow-transaction.entity';
import { CacheService } from '../cache/cache.service';
import { NotificationType, Role } from '../common/enums';
import { Notification } from '../notifications/entities/notification.entity';
import { Reservation } from '../reservations/entities/reservation.entity';
import { UploadsService } from '../uploads/uploads.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { AdminUpdateUserDto } from './dto/admin-update-user.dto';
import { AdminResetUserPasswordDto } from './dto/admin-reset-user-password.dto';
import { AdminCreateUserDto } from './dto/admin-create-user.dto';
import { AdminUserQueryDto } from './dto/admin-user-query.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { User } from './entities/user.entity';

export interface CreateUserInput {
  name: string;
  username: string;
  email: string;
  password: string;
  phone?: string;
  role?: Role;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(BorrowTransaction)
    private readonly borrowRepository: Repository<BorrowTransaction>,
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    private readonly uploadsService: UploadsService,
    private readonly cacheService: CacheService,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOneBy({ email: email.toLowerCase() });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOneBy({
      username: username.toLowerCase(),
    });
  }

  async findByUsernameWithPassword(username: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('LOWER(user.username) = LOWER(:username)', { username })
      .getOne();
  }

  async findActiveById(id: number): Promise<User | null> {
    return this.userRepository.findOneBy({ id, isActive: true });
  }

  async getProfile(userId: number): Promise<AuthenticatedUser> {
    return this.toResponse(await this.findRequiredActiveUser(userId));
  }

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<AuthenticatedUser> {
    const user = await this.findRequiredActiveUser(userId);
    await this.applyProfileUpdate(user, dto);
    await this.userRepository.save(user);
    await this.createNotification(
      user.id,
      'อัปเดตโปรไฟล์แล้ว',
      'ข้อมูลโปรไฟล์ของคุณได้รับการอัปเดตเรียบร้อยแล้ว',
      NotificationType.PROFILE_UPDATED,
    );
    return this.toResponse(user);
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
    }
    const user = await this.findByIdWithPassword(userId);
    if (!(await compare(dto.currentPassword, user.password))) {
      throw new BadRequestException('รหัสผ่านปัจจุบันไม่ถูกต้อง');
    }
    if (await compare(dto.newPassword, user.password)) {
      throw new BadRequestException('รหัสผ่านใหม่ต้องไม่เหมือนรหัสผ่านเดิม');
    }
    user.password = await hash(dto.newPassword, 12);
    await this.userRepository.save(user);
    await this.createNotification(
      user.id,
      'เปลี่ยนรหัสผ่านแล้ว',
      'รหัสผ่านของบัญชีถูกเปลี่ยนเรียบร้อยแล้ว',
      NotificationType.PASSWORD_CHANGED,
    );
    return { message: 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' };
  }

  async updatePassword(userId: number, password: string): Promise<void> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :userId', { userId })
      .getOne();
    if (!user?.isActive) throw new NotFoundException('ไม่พบบัญชีผู้ใช้');
    user.password = await hash(password, 12);
    await this.userRepository.save(user);
    await this.createNotification(
      user.id,
      'ตั้งรหัสผ่านใหม่แล้ว',
      'รหัสผ่านของบัญชีถูกตั้งใหม่เรียบร้อยแล้ว',
      NotificationType.PASSWORD_CHANGED,
    );
  }

  async findAllForAdmin(query: AdminUserQueryDto) {
    const builder = this.userRepository.createQueryBuilder('user');
    if (query.search) {
      builder.andWhere(
        '(user.name ILIKE :search OR user.username ILIKE :search OR user.email ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }
    if (query.role) builder.andWhere('user.role = :role', { role: query.role });
    if (query.isActive !== undefined) {
      builder.andWhere('user.isActive = :isActive', {
        isActive: query.isActive,
      });
    }
    const [users, total] = await builder
      .orderBy('user.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    return {
      data: users.map((user) => this.toResponse(user)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  async findOneForAdmin(id: number) {
    const user = await this.findRequiredUser(id);
    const [borrows, reservations] = await Promise.all([
      this.borrowRepository.find({
        where: { userId: id },
        relations: { book: true },
        order: { requestedAt: 'DESC' },
        take: 20,
      }),
      this.reservationRepository.find({
        where: { userId: id },
        relations: { book: true },
        order: { reservedAt: 'DESC' },
        take: 20,
      }),
    ]);
    return { user: this.toResponse(user), borrows, reservations };
  }

  async createForAdmin(dto: AdminCreateUserDto): Promise<AuthenticatedUser> {
    if (dto.password !== dto.confirmPassword) {
      throw new BadRequestException('รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน');
    }

    const [existingUsername, existingEmail] = await Promise.all([
      this.findByUsername(dto.username),
      this.findByEmail(dto.email),
    ]);
    if (existingUsername || existingEmail) {
      throw new ConflictException('ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้งานแล้ว');
    }

    const user = await this.create({
      name: dto.name,
      username: dto.username,
      email: dto.email,
      password: await hash(dto.password, 12),
      phone: dto.phone,
      role: dto.role,
    });
    return this.toResponse(user);
  }

  async updateForAdmin(
    id: number,
    dto: AdminUpdateUserDto,
    adminId: number,
  ): Promise<AuthenticatedUser> {
    if (id === adminId && dto.role !== undefined && dto.role !== Role.ADMIN) {
      throw new ForbiddenException('ไม่สามารถลดสิทธิ์แอดมินของตนเองได้');
    }
    if (id === adminId && dto.isActive === false) {
      throw new ForbiddenException('ไม่สามารถระงับบัญชีของตนเองได้');
    }

    const user = await this.findRequiredUser(id);
    const permissionChanged =
      (dto.role !== undefined && dto.role !== user.role) ||
      (dto.isActive !== undefined && dto.isActive !== user.isActive);
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    await this.applyProfileUpdate(user, dto);
    const saved = await this.userRepository.save(user);
    if (permissionChanged) await this.cacheService.invalidateDashboardCache();
    return this.toResponse(saved);
  }

  async resetPasswordForAdmin(
    id: number,
    dto: AdminResetUserPasswordDto,
  ): Promise<{ message: string }> {
    if (dto.newPassword !== dto.confirmPassword) {
      throw new BadRequestException('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
    }
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();
    if (!user) throw new NotFoundException('ไม่พบบัญชีผู้ใช้');
    user.password = await hash(dto.newPassword, 12);
    await this.userRepository.save(user);
    await this.createNotification(
      user.id,
      'แอดมินตั้งรหัสผ่านใหม่แล้ว',
      'รหัสผ่านของบัญชีถูกตั้งใหม่โดยผู้ดูแลระบบ',
      NotificationType.PASSWORD_CHANGED,
    );
    return { message: 'ตั้งรหัสผ่านใหม่เรียบร้อยแล้ว' };
  }

  async updateStatus(
    id: number,
    isActive: boolean,
    adminId: number,
  ): Promise<AuthenticatedUser> {
    if (id === adminId && !isActive) {
      throw new ForbiddenException('ไม่สามารถระงับบัญชีของตนเองได้');
    }
    const user = await this.findRequiredUser(id);
    user.isActive = isActive;
    const saved = await this.userRepository.save(user);
    await this.cacheService.invalidateDashboardCache();
    return this.toResponse(saved);
  }

  async updateRole(
    id: number,
    role: Role,
    adminId: number,
  ): Promise<AuthenticatedUser> {
    if (id === adminId && role !== Role.ADMIN) {
      throw new ForbiddenException('ไม่สามารถลดสิทธิ์แอดมินของตนเองได้');
    }
    const user = await this.findRequiredUser(id);
    user.role = role;
    const saved = await this.userRepository.save(user);
    await this.cacheService.invalidateDashboardCache();
    return this.toResponse(saved);
  }

  async removeForAdmin(
    id: number,
    adminId: number,
  ): Promise<{ message: string }> {
    if (id === adminId) {
      throw new ForbiddenException('ไม่สามารถลบบัญชีของตนเองได้');
    }

    const user = await this.findRequiredUser(id);
    const [borrowCount, reservationCount] = await Promise.all([
      this.borrowRepository.count({ where: { userId: id } }),
      this.reservationRepository.count({ where: { userId: id } }),
    ]);

    if (borrowCount > 0 || reservationCount > 0) {
      throw new BadRequestException(
        'ผู้ใช้นี้มีประวัติการยืมหรือจอง จึงไม่สามารถลบได้เพื่อรักษาประวัติของระบบ',
      );
    }

    await this.userRepository.remove(user);
    await this.uploadsService.deletePublicFile(user.profileImage);
    await this.cacheService.invalidateDashboardCache();
    return { message: 'ลบผู้ใช้งานเรียบร้อยแล้ว' };
  }

  async create(input: CreateUserInput): Promise<User> {
    const user = this.userRepository.create({
      ...input,
      username: input.username.toLowerCase(),
      email: input.email.toLowerCase(),
      phone: input.phone ?? null,
      profileImage: null,
      role: input.role ?? Role.USER,
      isActive: true,
    });

    try {
      const saved = await this.userRepository.save(user);
      await this.cacheService.invalidateDashboardCache();
      return saved;
    } catch (error: unknown) {
      if (error instanceof QueryFailedError) {
        const driverError = error.driverError as unknown;

        if (
          typeof driverError === 'object' &&
          driverError !== null &&
          'code' in driverError &&
          driverError.code === '23505'
        ) {
          throw new ConflictException('ชื่อผู้ใช้หรืออีเมลนี้ถูกใช้งานแล้ว');
        }
      }

      throw error;
    }
  }

  async updateProfileImage(
    userId: number,
    file: Express.Multer.File,
  ): Promise<AuthenticatedUser> {
    const user = await this.findRequiredActiveUser(userId);
    const oldProfileImage = user.profileImage;
    const newProfileImage = await this.uploadsService.validateAndGetPublicPath(
      file,
      'profiles',
    );

    user.profileImage = newProfileImage;
    try {
      await this.userRepository.save(user);
    } catch (error: unknown) {
      await this.uploadsService.deleteUploadedFile(file);
      throw error;
    }

    await this.uploadsService.deletePublicFile(oldProfileImage);
    return this.toResponse(user);
  }

  async removeProfileImage(userId: number): Promise<AuthenticatedUser> {
    const user = await this.findRequiredActiveUser(userId);
    const oldProfileImage = user.profileImage;

    if (!oldProfileImage) {
      return this.toResponse(user);
    }

    user.profileImage = null;
    await this.userRepository.save(user);
    await this.uploadsService.deletePublicFile(oldProfileImage);
    return this.toResponse(user);
  }

  private async findRequiredActiveUser(id: number): Promise<User> {
    const user = await this.findActiveById(id);
    if (!user) {
      throw new NotFoundException('ไม่พบบัญชีผู้ใช้');
    }
    return user;
  }

  private async findRequiredUser(id: number): Promise<User> {
    const user = await this.userRepository.findOneBy({ id });
    if (!user) throw new NotFoundException('ไม่พบบัญชีผู้ใช้');
    return user;
  }

  private async findByIdWithPassword(id: number): Promise<User> {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .andWhere('user.isActive = true')
      .getOne();
    if (!user) throw new NotFoundException('ไม่พบบัญชีผู้ใช้');
    return user;
  }

  private async applyProfileUpdate(
    user: User,
    dto: UpdateProfileDto,
  ): Promise<void> {
    if (dto.email && dto.email !== user.email) {
      const duplicate = await this.findByEmail(dto.email);
      if (duplicate && duplicate.id !== user.id) {
        throw new ConflictException('อีเมลนี้ถูกใช้งานแล้ว');
      }
      user.email = dto.email;
    }
    user.name = dto.name ?? user.name;
    if (dto.phone !== undefined) user.phone = dto.phone || null;
  }

  private createNotification(
    userId: number,
    title: string,
    message: string,
    type: NotificationType,
  ): Promise<Notification> {
    return this.notificationRepository.save(
      this.notificationRepository.create({
        userId,
        title,
        message,
        type,
        isRead: false,
      }),
    );
  }

  private toResponse(user: User): AuthenticatedUser {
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
