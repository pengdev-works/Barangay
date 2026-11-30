import { NextFunction, Request, Response } from 'express';
import * as announcementService from '../services/announcement.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await announcementService.listAnnouncements(
      { role: req.user!.role, barangayId: req.user!.barangayId },
      req.query
    );
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await announcementService.createAnnouncement(
      { id: req.user!.id, role: req.user!.role, barangayId: req.user!.barangayId },
      req.body
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await announcementService.updateAnnouncement(
      String(req.params.id),
      { id: req.user!.id, role: req.user!.role, barangayId: req.user!.barangayId },
      req.body
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await announcementService.deleteAnnouncement(String(req.params.id), {
      id: req.user!.id,
      role: req.user!.role,
      barangayId: req.user!.barangayId,
    });
    res.json({ success: true, message: 'Announcement deleted' });
  } catch (err) {
    next(err);
  }
}
