import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response';

export function adminAuth(req: Request, res: Response, next: NextFunction) {
  if (!(req.session as any)?.adminId) {
    return errorResponse(res, 1002, 'Session已过期', 401);
  }
  next();
}
