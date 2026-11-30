import { NextFunction, Request, Response } from 'express';
import * as notificationService from '../services/notification.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationService.listNotifications(req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markRead(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await notificationService.markAsRead(String(req.params.id), req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function markAllRead(req: Request, res: Response, next: NextFunction) {
  try {
    await notificationService.markAllAsRead(req.user!.id);
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}
