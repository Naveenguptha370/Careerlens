import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

const transporter = env.hasSMTP
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

export async function sendEmail(to: string, subject: string, html: string): Promise<{ sent: boolean; previewOnly: boolean }> {
  if (!transporter) {
    logger.info('Email skipped (SMTP not configured)', { to, subject });
    return { sent: false, previewOnly: true };
  }

  try {
    await transporter.sendMail({
      from: env.SMTP_FROM,
      to,
      subject,
      html,
    });
    return { sent: true, previewOnly: false };
  } catch (err) {
    logger.error('Email delivery failed', { to, subject, error: err instanceof Error ? err.message : String(err) });
    return { sent: false, previewOnly: false };
  }
}
