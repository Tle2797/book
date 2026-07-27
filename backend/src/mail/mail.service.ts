import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    const host = this.configService.get<string>('MAIL_HOST')?.trim();
    const user = this.configService.get<string>('MAIL_USER')?.trim();
    const password = this.configService
      .get<string>('MAIL_PASSWORD')
      ?.replace(/\s+/g, '');
    const port = this.configService.get<number>('MAIL_PORT', 587);
    this.from =
      this.configService.get<string>('MAIL_FROM')?.trim() ||
      'ห้องสมุดออนไลน์ <no-reply@example.com>';
    this.transporter =
      host && user && password
        ? nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass: password },
          })
        : null;
  }

  async sendPasswordResetOtp(
    email: string,
    otp: string,
    expiresMinutes: number,
  ): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn('Mail service is not configured');
      return false;
    }
    try {
      await this.transporter.sendMail({
        from: this.from,
        to: email,
        subject: `${otp} คือรหัส OTP สำหรับตั้งรหัสผ่านใหม่`,
        text: `รหัส OTP ของคุณคือ ${otp} รหัสนี้จะหมดอายุภายใน ${expiresMinutes} นาที หากคุณไม่ได้เป็นผู้ร้องขอ สามารถละเว้นอีเมลนี้ได้`,
        html: `
          <div style="margin:0;background:#f1f5f9;padding:32px 16px;font-family:Arial,sans-serif;color:#0f172a">
            <div style="margin:0 auto;max-width:520px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;padding:32px">
              <h1 style="margin:0;font-size:22px">ตั้งรหัสผ่านใหม่</h1>
              <p style="margin:12px 0 0;color:#475569;line-height:1.6">นำรหัส OTP ด้านล่างไปกรอกในระบบห้องสมุด</p>
              <div style="margin:24px 0;border-radius:12px;background:#eff6ff;padding:20px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:#1d4ed8">${otp}</div>
              <p style="margin:0;color:#475569;line-height:1.6">รหัสนี้จะหมดอายุภายใน ${expiresMinutes} นาที และใช้ได้เพียงครั้งเดียว</p>
              <p style="margin:16px 0 0;color:#94a3b8;font-size:13px;line-height:1.6">หากคุณไม่ได้เป็นผู้ร้องขอ สามารถละเว้นอีเมลนี้ได้ และไม่ควรแจ้งรหัส OTP ให้บุคคลอื่นทราบ</p>
            </div>
          </div>
        `,
      });
      return true;
    } catch {
      this.logger.warn('Unable to send password reset email');
      return false;
    }
  }
}
