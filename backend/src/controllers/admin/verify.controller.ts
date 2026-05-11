import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';

/**
 * 扫码核销
 * POST /api/admin/verify/scan
 */
export async function scan(req: Request, res: Response) {
  const { qrCodeHash, deviceId } = req.body;
  const adminId = (req.session as any)?.adminId;

  if (!qrCodeHash) {
    return errorResponse(res, 1001, '缺少核销码');
  }

  // 查找待核销的已支付订单
  const orders = await prisma.order.findMany({
    where: { status: 'paid' },
    include: { ticketType: true, user: true },
  });

  let matchedOrder = null;
  for (const order of orders) {
    // 生成该订单的核销码进行比对
    const crypto = require('crypto');
    const timestamp = Math.floor(Date.now() / 30000) * 30000;
    const secret = process.env.QR_CODE_SECRET || '';
    const raw = `${order.id}${order.user.openid}${timestamp}${secret}`;
    const expectedHash = crypto.createHash('sha256')
      .update(crypto.createHash('md5').update(raw).digest('hex'))
      .digest('hex');

    if (expectedHash === qrCodeHash) {
      matchedOrder = order;
      break;
    }
  }

  if (!matchedOrder) {
    return errorResponse(res, 6001, '二维码无效，请确认正确');
  }

  // 检查是否今日有效
  const today = new Date().toISOString().slice(0, 10);
  const visitDate = matchedOrder.visitDate.toISOString().slice(0, 10);
  if (visitDate !== today) {
    return errorResponse(res, 6001, '该票非今日有效');
  }

  // 检查是否已核销
  const existingVerify = await prisma.verifyRecord.findFirst({
    where: { orderId: matchedOrder.id },
  });
  if (existingVerify) {
    return errorResponse(res, 6002, `已核销，核销时间：${existingVerify.verifyTime}`);
  }

  // 记录核销
  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: matchedOrder.id }, data: { status: 'verified' } });
    await tx.verifyRecord.create({
      data: { orderId: matchedOrder.id, qrCodeHash, operatorId: adminId, deviceId },
    });
  });

  return successResponse(res, {
    orderId: matchedOrder.id,
    orderNo: matchedOrder.orderNo,
    ticketTypeName: matchedOrder.ticketType.name,
    quantity: matchedOrder.quantity,
    visitDate: matchedOrder.visitDate,
    phone: matchedOrder.user.phone,
    verifyTime: new Date().toISOString(),
    operatorName: (req.session as any)?.username || '',
  });
}

/**
 * 获取核销记录
 * GET /api/admin/verify/records
 */
export async function records(req: Request, res: Response) {
  const date = (req.query.date as string) || new Date().toISOString().slice(0, 10);
  const page = parseInt(req.query.page as string, 10) || 1;
  const pageSize = parseInt(req.query.pageSize as string, 10) || 20;

  const startOfDay = new Date(date);
  const endOfDay = new Date(date);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const where = { verifyTime: { gte: startOfDay, lt: endOfDay } };

  const [total, list] = await Promise.all([
    prisma.verifyRecord.count({ where }),
    prisma.verifyRecord.findMany({
      where,
      include: { order: { include: { ticketType: true } }, operator: true },
      orderBy: { verifyTime: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const verifiedCount = await prisma.verifyRecord.count({
    where: { verifyTime: { gte: startOfDay, lt: endOfDay } },
  });

  return successResponse(res, {
    total,
    list: list.map((r) => ({
      orderId: r.orderId,
      orderNo: r.order.orderNo,
      ticketTypeName: r.order.ticketType.name,
      quantity: r.order.quantity,
      verifyTime: r.verifyTime,
      operatorName: r.operator.username,
      deviceId: r.deviceId,
      offlineFlag: false,
    })),
    summary: {
      totalVerified: verifiedCount,
      offlineVerified: 0,
      failedCount: 0,
    },
  });
}
