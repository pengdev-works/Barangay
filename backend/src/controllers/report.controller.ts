import { NextFunction, Request, Response } from 'express';
import * as reportService from '../services/report.service';

export async function municipalDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await reportService.getMunicipalDashboard(
      req.query.startDate as string | undefined,
      req.query.endDate as string | undefined
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function barangayDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await reportService.getBarangayDashboard(
      req.scopedBarangayId!,
      req.query.startDate as string | undefined,
      req.query.endDate as string | undefined
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function residentDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await reportService.getResidentDashboard(
      req.user!.id,
      req.user!.residentId,
      req.user!.barangayId
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function reportSummary(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await reportService.getReportData(
      { role: req.user!.role, barangayId: req.user!.barangayId },
      req.query as Record<string, string | undefined>
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function exportCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const rows = await reportService.getReportData(
      { role: req.user!.role, barangayId: req.user!.barangayId },
      req.query as Record<string, string | undefined>
    );
    const csv = reportService.buildCsvReport(rows, req.user!.role === 'MUNICIPAL_ADMIN');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="lapaz-bmis-report.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function auditLogs(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await reportService.listAuditLogs(
      { role: req.user!.role, barangayId: req.user!.barangayId },
      req.query
    );
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}
