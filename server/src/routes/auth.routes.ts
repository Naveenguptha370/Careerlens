import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { hashPassword, PASSWORD_MESSAGE, PASSWORD_REGEX, verifyPassword } from '../utils/password.js';
import { generateOpaqueToken, hashToken, signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { createNotification, logActivity } from '../services/audit.service.js';
import { sendEmail } from '../services/email.service.js';

const router = Router();
const REFRESH_COOKIE = 'cl_refresh_token';

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().regex(PASSWORD_REGEX, PASSWORD_MESSAGE),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

const forgotSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
});

const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().regex(PASSWORD_REGEX, PASSWORD_MESSAGE),
});

const verifySchema = z.object({
  token: z.string().min(10),
});

function setRefreshCookie(res: Parameters<typeof sendSuccess>[0], token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE || env.isProd,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function publicUser(user: { id: string; email: string; fullName: string; role: string; status: string; emailVerified: boolean; createdAt: Date }) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    status: user.status,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body as z.infer<typeof registerSchema>;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw AppError.conflict('An account with this email already exists.', 'EMAIL_EXISTS');
    }

    const passwordHash = await hashPassword(password);
    const verificationToken = generateOpaqueToken();

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          fullName,
          email,
          passwordHash,
          role: 'JOB_SEEKER',
          verificationToken,
          profile: { create: {} },
        },
      });
      return created;
    });

    const accessToken = signAccessToken(user);
    const refresh = signRefreshToken(user.id);
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refresh.tokenHash,
        expiresAt: refresh.expiresAt,
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip,
      },
    });

    setRefreshCookie(res, refresh.token);

    await createNotification({
      userId: user.id,
      type: 'SYSTEM',
      title: 'Welcome to CareerLens',
      message: 'Upload your first resume to get an AI-powered quality estimate and start matching jobs.',
      link: '/resumes/upload',
    });

    await logActivity({ userId: user.id, action: 'AUTH_REGISTER', entityType: 'User', entityId: user.id, ipAddress: req.ip });

    const verifyLink = `${env.CLIENT_URL}/verify-email?token=${verificationToken}`;
    await sendEmail(user.email, 'Verify your CareerLens email', `<p>Welcome ${user.fullName}, verify your email here: <a href="${verifyLink}">${verifyLink}</a></p>`);

    sendSuccess(
      res,
      {
        user: publicUser(user),
        accessToken,
        ...(env.isProd ? {} : { devVerificationToken: verificationToken }),
      },
      201
    );
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw AppError.unauthorized('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    if (user.status === 'SUSPENDED') {
      throw AppError.forbidden('Your account has been suspended.', 'ACCOUNT_SUSPENDED');
    }

    const accessToken = signAccessToken(user);
    const refresh = signRefreshToken(user.id);

    await prisma.$transaction([
      prisma.refreshToken.create({
        data: {
          userId: user.id,
          tokenHash: refresh.tokenHash,
          expiresAt: refresh.expiresAt,
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
        },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
    ]);

    setRefreshCookie(res, refresh.token);
    await logActivity({ userId: user.id, action: 'AUTH_LOGIN', entityType: 'User', entityId: user.id, ipAddress: req.ip });

    sendSuccess(res, { user: publicUser(user), accessToken });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!token) {
      throw AppError.unauthorized('Missing refresh token', 'REFRESH_MISSING');
    }

    const payload = verifyRefreshToken(token);
    const tokenHash = hashToken(token);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date() || stored.userId !== payload.sub) {
      throw AppError.unauthorized('Invalid or expired refresh token', 'REFRESH_INVALID');
    }

    if (stored.user.status === 'SUSPENDED') {
      throw AppError.forbidden('Account is suspended', 'ACCOUNT_SUSPENDED');
    }

    const nextRefresh = signRefreshToken(stored.userId);
    await prisma.$transaction([
      prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } }),
      prisma.refreshToken.create({
        data: {
          userId: stored.userId,
          tokenHash: nextRefresh.tokenHash,
          expiresAt: nextRefresh.expiresAt,
          userAgent: req.headers['user-agent'],
          ipAddress: req.ip,
        },
      }),
    ]);

    setRefreshCookie(res, nextRefresh.token);
    const accessToken = signAccessToken(stored.user);
    sendSuccess(res, { user: publicUser(stored.user), accessToken });
  } catch (err) {
    if (err instanceof AppError) return next(err);
    return next(AppError.unauthorized('Invalid refresh token', 'REFRESH_INVALID'));
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (token) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashToken(token), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
    sendSuccess(res, { message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/verify-email', validate(verifySchema), async (req, res, next) => {
  try {
    const { token } = req.body as z.infer<typeof verifySchema>;
    const user = await prisma.user.findUnique({ where: { verificationToken: token } });
    if (!user) {
      throw AppError.badRequest('Invalid or expired verification token.');
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, verificationToken: null },
    });
    sendSuccess(res, { message: 'Email verified successfully.' });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', authLimiter, validate(forgotSchema), async (req, res, next) => {
  try {
    const { email } = req.body as z.infer<typeof forgotSchema>;
    const user = await prisma.user.findUnique({ where: { email } });
    let devResetToken: string | undefined;

    if (user) {
      const resetToken = generateOpaqueToken();
      await prisma.user.update({
        where: { id: user.id },
        data: {
          resetPasswordToken: hashToken(resetToken),
          resetPasswordExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      const resetLink = `${env.CLIENT_URL}/reset-password?token=${resetToken}`;
      await sendEmail(user.email, 'Reset your CareerLens password', `<p>Reset your password here: <a href="${resetLink}">${resetLink}</a></p>`);
      if (!env.isProd) devResetToken = resetToken;
    }

    sendSuccess(res, {
      message: 'If an account matches that email, a password reset link has been sent.',
      ...(devResetToken ? { devResetToken } : {}),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authLimiter, validate(resetSchema), async (req, res, next) => {
  try {
    const { token, password } = req.body as z.infer<typeof resetSchema>;
    const tokenHash = hashToken(token);
    const user = await prisma.user.findFirst({
      where: {
        resetPasswordToken: tokenHash,
        resetPasswordExpiresAt: { gt: new Date() },
      },
    });
    if (!user) {
      throw AppError.badRequest('Invalid or expired password reset token.');
    }

    const passwordHash = await hashPassword(password);
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, resetPasswordToken: null, resetPasswordExpiresAt: null },
      }),
      prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    sendSuccess(res, { message: 'Password updated successfully. Please sign in.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        emailVerified: true,
        lastLoginAt: true,
        createdAt: true,
        profile: true,
      },
    });
    if (!user) throw AppError.notFound('User not found');
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
});

export default router;
