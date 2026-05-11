import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';
import { incrementStock } from '../../services/stock.service';

/**
 * 游客申请退票
 * POST /api/tourist/refund/apply
 */
export async function apply(req: Request, res: Response) {
  const openid = (req as any).openid;
  const { orderId, reason } = req.body;

  if (!orderId) return errorResponse(res, 1001, '缺少订单ID');

  const user = await prisma.user.findUnique({ where: { openid } });
  if (!user) return errorResponse(res, 1002, '用户不存在');

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    include: { ticketType: true },
  });

  if (!order) return errorResponse(res, 2001, '订单不存在');
  if (order.status === 'verified') return errorResponse(res, 2002, '订单已核销，不可退票');
  if (order.status === 'refunded') return errorResponse(res, 2002, '订单已退款，无需重复操作');
  if (order.status !== 'paid') return errorResponse(res, 2002, '订单未支付，无法退票');

  // 计算手续费
  const now = new Date();
  const visitDate = new Date(order.visitDate);
  const hoursBefore = (visitDate.getTime() - now.getTime()) / (1000 * 60 * 60);

  let refundRate = 1.0;
  if (hoursBefore < 2) refundRate = 0.7;
  else if (hoursBefore < 24) refundRate = 0.9;

  const refundAmount = Number(order.amount) * refundRate;
  const refundFee = Number(order.amount) - refundAmount;

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: { status: 'refunded' } });
    await tx.paymentRecord.update({
      where: { orderId: order.id },
      data: { refundAmount, refundTime: new Date() },
    });
    // 回补库存
    await incrementStock(order.ticketTypeId, order.visitDate.toISOString().slice(0, 10), order.quantity);
  });

  return successResponse(res, {
    orderId: order.id,
    refundAmount,
    refundFee,
    estimatedArrival: '24小时内到账',
    status: 'refunded',
  });
}

/**
 * 管理员处理退款
 * POST /api/admin/orders/:orderId/refund
 */
export async function adminRefund(req: Request, res: Response) {
  const orderId = parseInt(req.params.orderId as string, 10);
  const { refundAmount, reason } = req.body;

  if (!refundAmount) return errorResponse(res, 1001, '缺少退款金额');

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { ticketType: true } });
  if (!order) return errorResponse(res, 2001, '订单不存在');
  if (order.status !== 'paid' && order.status !== 'pending') return errorResponse(res, 2002, '订单状态异常');

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: { status: 'refunded' } });
    await tx.paymentRecord.upsert({
      where: { orderId: order.id },
      create: { orderId: order.id, amount: order.amount, refundAmount, refundTime: new Date() },
      update: { refundAmount, refundTime: new Date() },
    });
    await incrementStock(order.ticketTypeId, order.visitDate.toISOString().slice(0, 10), order.quantity);
  });

  return successResponse(res, null, '退款已处理');
}
