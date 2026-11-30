import { NextFunction, Request, Response } from 'express';
import * as residentService from '../services/resident.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await residentService.listResidents(req.scopedBarangayId!, req.query);
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await residentService.getResidentById(String(req.params.id), {
      role: req.user!.role,
      barangayId: req.user!.barangayId,
      residentId: req.user!.residentId,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await residentService.createResident(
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
    const data = await residentService.updateResident(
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

export async function verify(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await residentService.verifyResident(
      String(req.params.id),
      req.scopedBarangayId!,
      req.body.verificationStatus,
      req.body.verificationNotes,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function archive(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await residentService.archiveResident(
      String(req.params.id),
      req.scopedBarangayId!,
      req.body.isArchived,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
