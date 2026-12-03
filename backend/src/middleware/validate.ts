import { Request, Response, NextFunction } from 'express';
import { ZodTypeAny } from 'zod';

interface Validators {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export function validate(validators: Validators) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (validators.params) {
        req.params = validators.params.parse(req.params);
      }
      if (validators.query) {
        req.query = validators.query.parse(req.query);
      }
      if (validators.body) {
        req.body = validators.body.parse(req.body);
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
