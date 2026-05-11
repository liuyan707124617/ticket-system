import { Response, Request, NextFunction } from 'express';

export function successResponse(res: Response, data: any = null, message = 'success') {
  return res.json({ code: 0, message, data });
}

export function errorResponse(res: Response, code: number, message: string, status = 400) {
  return res.status(status).json({ code, message, data: null });
}

export class AppError extends Error {
  constructor(public code: number, message: string) {
    super(message);
    this.name = 'AppError';
  }
}
