import { Request, Response, NextFunction } from 'express';
import { errorResponse } from '../utils/response';

export function touristAuth(req: Request, res: Response, next: NextFunction) {
  const openid = req.headers['x-openid'] as string;
  if (!openid) {
    return errorResponse(res, 1002, '未授权', 401);
  }
  (req as any).openid = openid;
  next();
}
