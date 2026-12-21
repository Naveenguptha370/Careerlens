import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    sendSuccess(res, { items: notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });
    sendSuccess(res, { message: 'All notifications marked as read.' });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const existing = await prisma.notification.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Notification not found.');
    const updated = await prisma.notification.update({ where: { id: existing.id }, data: { isRead: true } });
    sendSuccess(res, updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.notification.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw AppError.notFound('Notification not found.');
    await prisma.notification.delete({ where: { id: existing.id } });
    sendSuccess(res, { message: 'Notification deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
