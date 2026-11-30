import { NextFunction, Request, Response } from 'express';
import * as userService from '../services/user.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await userService.listUsers(req.query, {
      role: req.user!.role,
      barangayId: req.user!.barangayId,
    });
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await userService.createOfficialUser(req.body, req.user!.id);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await userService.updateUser(String(req.params.id), req.body, req.user!.id);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await userService.updateUserStatus(
      String(req.params.id),
      req.body.accountStatus,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
