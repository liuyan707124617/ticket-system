import { Request, Response, NextFunction } from 'express';
import { errorResponse, AppError } from '../utils/response';
import logger from './logger';

export function errorHandler(err: Error, req: Request, res: Response, next: NextFunction) {
  logger.error(`[Error] ${err.message}`, { stack: err.stack });

  if (err instanceof AppError) {
    return errorResponse(res, err.code, err.message, 400);
  }

  return errorResponse(res, 9001, '系统错误', 500);
}
