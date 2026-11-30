import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { BadRequestError } from '../helpers/errors';

interface ValidationSchemas {
  body?: ZodSchema;
  query?: ZodSchema;
  params?: ZodSchema;
}

export function validate(schemas: ValidationSchemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      if (schemas.params) {
        const result = schemas.params.safeParse(req.params);
        if (!result.success) {
          throw BadRequestError('Invalid route parameters', result.error.flatten().fieldErrors);
        }
        req.params = result.data;
      }

      if (schemas.query) {
        const result = schemas.query.safeParse(req.query);
        if (!result.success) {
          throw BadRequestError('Invalid query parameters', result.error.flatten().fieldErrors);
        }
        req.query = result.data;
      }

      if (schemas.body) {
        const result = schemas.body.safeParse(req.body);
        if (!result.success) {
          throw BadRequestError('Validation failed', result.error.flatten().fieldErrors);
        }
        req.body = result.data;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
