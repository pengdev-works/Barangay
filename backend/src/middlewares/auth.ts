import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { UnauthorizedError, ForbiddenError } from '../helpers/errors';
import { verifyAccessToken } from '../helpers/jwt';

export async function authenticate(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw UnauthorizedError('Missing or invalid authorization header');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw UnauthorizedError('Missing access token');
    }

    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        barangayId: true,
        accountStatus: true,
        resident: {
          select: {
            id: true,
            verificationStatus: true,
          },
        },
      },
    });

    if (!user) {
      throw UnauthorizedError('Account not found');
    }

    if (user.accountStatus === 'SUSPENDED') {
      throw ForbiddenError('Your account has been suspended. Please contact an administrator.');
    }

    req.user = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      barangayId: user.barangayId,
      accountStatus: user.accountStatus,
      residentId: user.resident?.id ?? null,
      residentVerified: user.resident?.verificationStatus === 'VERIFIED',
    };

    next();
  } catch (err) {
    if (err instanceof Error && err.name === 'TokenExpiredError') {
      next(UnauthorizedError('Access token expired'));
      return;
    }
    if (err instanceof Error && err.name === 'JsonWebTokenError') {
      next(UnauthorizedError('Invalid access token'));
      return;
    }
    next(err);
  }
}
