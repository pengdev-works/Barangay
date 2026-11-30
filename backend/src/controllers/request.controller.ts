import { NextFunction, Request, Response } from 'express';
import * as requestService from '../services/request.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await requestService.listRequests(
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
    const data = await requestService.getRequestById(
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
    const data = await requestService.createRequest(
      req.scopedBarangayId!,
      { id: req.user!.id, role: req.user!.role, residentId: req.user!.residentId },
      req.body
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function review(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await requestService.reviewRequest(
      String(req.params.id),
      req.scopedBarangayId!,
      req.user!.id,
      req.body.remarks
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function decide(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await requestService.decideRequest(
      String(req.params.id),
      req.scopedBarangayId!,
      req.user!.id,
      req.body.decision,
      req.body.remarks
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function prepare(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await requestService.prepareRequest(
      String(req.params.id),
      req.scopedBarangayId!,
      req.user!.id,
      req.body.status,
      req.body.remarks
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function release(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await requestService.releaseRequest(
      String(req.params.id),
      req.scopedBarangayId!,
      req.user!.id,
      req.body.orNumber,
      req.body.remarks
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
