import { Injectable } from '@nestjs/common';
import nodemailer from 'nodemailer';
import { env } from '../../../config/env.js';
import { type Mail, Mailer } from '../application/mailer.port.js';

@Injectable()
export class SmtpMailer extends Mailer {
  private readonly config = env();
  private readonly transport = nodemailer.createTransport(this.config.SMTP_URL);

  async send(mail: Mail): Promise<void> {
    await this.transport.sendMail({ from: this.config.MAIL_FROM, ...mail });
  }
}
