import { NextFunction, Request, Response } from 'express';
import * as blotterService from '../services/blotter.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await blotterService.listBlotters(req.scopedBarangayId!, req.query);
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await blotterService.getBlotterById(String(req.params.id), req.scopedBarangayId!);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await blotterService.createBlotter(req.scopedBarangayId!, req.user!.id, req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await blotterService.updateBlotter(
      String(req.params.id),
      req.scopedBarangayId!,
      req.user!.id,
      req.body
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
