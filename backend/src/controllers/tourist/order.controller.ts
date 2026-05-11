import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';
import { generateQrCodeHash, getNextRefreshTime } from '../../utils/qrcode';

/**
 * 获取当前订单详情
 * GET /api/tourist/order/current
 */
export async function current(req: Request, res: Response) {
  const openid = (req as any).openid;
  const user = await prisma.user.findUnique({ where: { openid } });
  if (!user) {
    return errorResponse(res, 1002, '用户不存在');
  }

  const order = await prisma.order.findFirst({
    where: { userId: user.id, status: 'paid' },
    orderBy: { createdAt: 'desc' },
    include: { ticketType: true },
  });

  if (!order) {
    return errorResponse(res, 2001, '无已完成订单');
  }

  return successResponse(res, {
    orderId: order.id,
    orderNo: order.orderNo,
    ticketTypeName: order.ticketType.name,
    quantity: order.quantity,
    amount: Number(order.amount),
    visitDate: order.visitDate,
    status: order.status,
    createTime: order.createdAt,
    qrCodeRefreshTime: getNextRefreshTime().toISOString(),
  });
}

/**
 * 获取历史订单列表
 * GET /api/tourist/order/history
 */
export async function history(req: Request, res: Response) {
  const openid = (req as any).openid;
  const user = await prisma.user.findUnique({ where: { openid } });
  if (!user) return errorResponse(res, 1002, '用户不存在');

  const page = parseInt(req.query.page as string, 10) || 1;
  const pageSize = parseInt(req.query.pageSize as string, 10) || 10;
  const status = req.query.status as string;

  const where: any = { userId: user.id };
  if (status) where.status = status;

  const [total, list] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      include: { ticketType: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return successResponse(res, {
    total,
    list: list.map((o) => ({
      orderId: o.id,
      orderNo: o.orderNo,
      ticketTypeName: o.ticketType.name,
      quantity: o.quantity,
      amount: Number(o.amount),
      visitDate: o.visitDate,
      status: o.status,
      createTime: o.createdAt,
    })),
  });
}

/**
 * 获取待支付订单
 * GET /api/tourist/order/pending
 */
export async function pending(req: Request, res: Response) {
  const openid = (req as any).openid;
  const user = await prisma.user.findUnique({ where: { openid } });
  if (!user) return errorResponse(res, 1002, '用户不存在');

  const order = await prisma.order.findFirst({
    where: { userId: user.id, status: 'pending' },
    orderBy: { createdAt: 'desc' },
    include: { ticketType: true },
  });

  if (!order) {
    return errorResponse(res, 2001, '无待支付订单');
  }

  const remainingSeconds = Math.max(0, Math.floor((order.expireTime.getTime() - Date.now()) / 1000));

  return successResponse(res, {
    orderId: order.id,
    orderNo: order.orderNo,
    ticketTypeName: order.ticketType.name,
    quantity: order.quantity,
    amount: Number(order.amount),
    visitDate: order.visitDate,
    status: order.status,
    expireTime: order.expireTime,
    remainingSeconds,
  });
}

/**
 * 获取/刷新核销码
 * GET /api/tourist/order/qrcode
 */
export async function getQrCode(req: Request, res: Response) {
  const openid = (req as any).openid;
  const orderId = parseInt(req.query.orderId as string, 10);

  if (!orderId) return errorResponse(res, 1001, '缺少订单ID');

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: (await prisma.user.findUnique({ where: { openid } }))?.id },
    include: { ticketType: true },
  });

  if (!order) return errorResponse(res, 2001, '订单不存在');
  if (order.status !== 'paid') return errorResponse(res, 2002, '订单未支付');

  const qrCodeHash = generateQrCodeHash(order.id, openid, process.env.QR_CODE_SECRET || '');

  return successResponse(res, {
    qrCodeHash,
    qrCodeRefreshTime: getNextRefreshTime().toISOString(),
    ticketTypeName: order.ticketType.name,
    quantity: order.quantity,
    visitDate: order.visitDate,
  });
}
