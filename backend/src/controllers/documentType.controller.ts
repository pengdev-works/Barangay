import { NextFunction, Request, Response } from 'express';
import * as documentTypeService from '../services/documentType.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const activeOnly = req.user!.role === 'RESIDENT' || req.query.activeOnly === 'true';
    const data = await documentTypeService.listDocumentTypes(req.scopedBarangayId!, activeOnly);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentTypeService.createDocumentType(
      req.scopedBarangayId!,
      req.body,
      req.user!.id
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await documentTypeService.updateDocumentType(
      String(req.params.id),
      req.scopedBarangayId!,
      req.body,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
