import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../common/enums';
import { User } from '../users/entities/user.entity';
import { NotificationQueryDto } from './dto/notification-query.dto';
import { SendNotificationDto } from './dto/send-notification.dto';
import { Notification } from './entities/notification.entity';

export interface NotificationListResponse {
  data: Notification[];
  unreadCount: number;
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async findMine(
    userId: number,
    query: NotificationQueryDto,
  ): Promise<NotificationListResponse> {
    const builder = this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.userId = :userId', { userId });
    if (query.unreadOnly) {
      builder.andWhere('notification.isRead = false');
    }
    const [data, total] = await builder
      .orderBy('notification.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();
    const unreadCount = await this.notificationRepository.countBy({
      userId,
      isRead: false,
    });
    return {
      data,
      unreadCount,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  }

  async markRead(id: number, userId: number): Promise<Notification> {
    const notification = await this.findOwned(id, userId);
    notification.isRead = true;
    return this.notificationRepository.save(notification);
  }

  async markAllRead(userId: number): Promise<{ message: string }> {
    await this.notificationRepository.update(
      { userId, isRead: false },
      { isRead: true },
    );
    return { message: 'ทำเครื่องหมายว่าอ่านทั้งหมดแล้ว' };
  }

  async remove(id: number, userId: number): Promise<{ message: string }> {
    await this.notificationRepository.remove(await this.findOwned(id, userId));
    return { message: 'ลบการแจ้งเตือนแล้ว' };
  }

  async send(dto: SendNotificationDto): Promise<{ sent: number }> {
    const userIds = dto.userId
      ? [await this.findActiveUserId(dto.userId)]
      : (
          await this.userRepository.find({
            select: { id: true },
            where: { isActive: true, role: Role.USER },
          })
        ).map((user) => user.id);
    if (userIds.length === 0) return { sent: 0 };
    await this.notificationRepository.save(
      userIds.map((userId) =>
        this.notificationRepository.create({
          userId,
          title: dto.title.trim(),
          message: dto.message.trim(),
          type: dto.type,
          isRead: false,
        }),
      ),
    );
    return { sent: userIds.length };
  }

  private async findOwned(id: number, userId: number): Promise<Notification> {
    const notification = await this.notificationRepository.findOneBy({
      id,
      userId,
    });
    if (!notification) throw new NotFoundException('ไม่พบการแจ้งเตือน');
    return notification;
  }

  private async findActiveUserId(userId: number): Promise<number> {
    const user = await this.userRepository.findOneBy({
      id: userId,
      isActive: true,
    });
    if (!user) throw new NotFoundException('ไม่พบผู้ใช้ที่ต้องการ');
    return user.id;
  }
}
