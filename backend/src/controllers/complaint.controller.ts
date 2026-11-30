import { NextFunction, Request, Response } from 'express';
import * as complaintService from '../services/complaint.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await complaintService.listComplaints(
      req.scopedBarangayId!,
      { role: req.user!.role, residentId: req.user!.residentId },
      req.query
    );
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await complaintService.getComplaintById(
      String(req.params.id),
      req.scopedBarangayId!,
      { role: req.user!.role, residentId: req.user!.residentId }
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await complaintService.createComplaint(
      req.scopedBarangayId!,
      { id: req.user!.id, residentId: req.user!.residentId },
      req.body
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function assign(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await complaintService.assignComplaint(
      String(req.params.id),
      req.scopedBarangayId!,
      req.body.assignedToId,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await complaintService.updateComplaintStatus(
      String(req.params.id),
      req.scopedBarangayId!,
      req.body.status,
      req.body.resolutionNotes,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
