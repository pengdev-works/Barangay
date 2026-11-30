import { NextFunction, Request, Response } from 'express';
import * as barangayService from '../services/barangay.service';

export async function getPublicList(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await barangayService.listPublicBarangays();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await barangayService.listBarangays(req.query);
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await barangayService.getBarangayById(
      String(req.params.id),
      req.user!.role,
      req.user!.barangayId
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await barangayService.createBarangay(req.body, req.user!.id);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await barangayService.updateBarangay(
      String(req.params.id),
      req.body,
      req.user!.id,
      req.user!.role,
      req.user!.barangayId
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await barangayService.updateBarangayStatus(
      String(req.params.id),
      req.body.status,
      req.user!.id
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function assignOfficial(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await barangayService.assignBarangayOfficial(
      String(req.params.id),
      req.body,
      req.user!.id
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
