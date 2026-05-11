import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';

/**
 * 订单列表
 * GET /api/admin/orders
 */
export async function list(req: Request, res: Response) {
  const { visitDate, phone, status } = req.query;
  const page = parseInt(req.query.page as string, 10) || 1;
  const pageSize = parseInt(req.query.pageSize as string, 10) || 20;

  const where: any = {};
  if (visitDate) where.visitDate = new Date(visitDate as string);
  if (status) where.status = status;
  if (phone) {
    where.user = { phone: { contains: phone as string } };
  }

  const [total, orders] = await Promise.all([
    prisma.order.count({ where, include: { user: true } }),
    prisma.order.findMany({
      where,
      include: { user: true, ticketType: true },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const summary = await prisma.order.groupBy({
    by: ['status'],
    _count: true,
    _sum: { amount: true },
  });

  return successResponse(res, {
    total,
    list: orders.map((o) => ({
      orderId: o.id,
      orderNo: o.orderNo,
      phone: o.user.phone ? o.user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : '',
      ticketTypeName: o.ticketType.name,
      quantity: o.quantity,
      amount: Number(o.amount),
      visitDate: o.visitDate,
      status: o.status,
      createTime: o.createdAt,
    })),
    summary: {
      totalOrders: total,
      paidOrders: summary.find((s) => s.status === 'paid')?._count || 0,
      pendingOrders: summary.find((s) => s.status === 'pending')?._count || 0,
      totalAmount: summary.reduce((sum, s) => sum + Number(s._sum.amount || 0), 0),
    },
  });
}

/**
 * 订单详情
 * GET /api/admin/orders/:orderId
 */
export async function detail(req: Request, res: Response) {
  const orderId = parseInt(req.params.orderId as string, 10);

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true, ticketType: true, paymentRecord: true },
  });

  if (!order) return errorResponse(res, 2001, '订单不存在');

  return successResponse(res, {
    orderId: order.id,
    orderNo: order.orderNo,
    userId: order.userId,
    phone: order.user.phone,
    ticketTypeName: order.ticketType.name,
    quantity: order.quantity,
    amount: Number(order.amount),
    visitDate: order.visitDate,
    status: order.status,
    createTime: order.createdAt,
    paymentTime: order.paymentRecord?.paymentTime,
    paymentRecord: order.paymentRecord ? {
      transactionId: order.paymentRecord.transactionId,
      amount: Number(order.paymentRecord.amount),
      paymentTime: order.paymentRecord.paymentTime,
    } : null,
  });
}
