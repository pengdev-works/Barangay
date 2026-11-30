import { NextFunction, Request, Response } from 'express';
import * as householdService from '../services/household.service';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await householdService.listHouseholds(req.scopedBarangayId!, req.query);
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getOne(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await householdService.getHouseholdById(String(req.params.id), req.scopedBarangayId!);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await householdService.createHousehold(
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
    const data = await householdService.updateHousehold(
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

export async function addMember(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await householdService.addHouseholdMember(
      String(req.params.id),
      req.scopedBarangayId!,
      req.body,
      req.user!.id
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction) {
  try {
    await householdService.removeHouseholdMember(
      String(req.params.id),
      String(req.params.memberId),
      req.scopedBarangayId!,
      req.user!.id
    );
    res.json({ success: true, message: 'Member removed from household' });
  } catch (err) {
    next(err);
  }
}
