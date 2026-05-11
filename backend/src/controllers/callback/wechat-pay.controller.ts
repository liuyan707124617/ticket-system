import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';
import { removeOrderLock } from '../../services/stock.service';
import redis from '../../config/redis';

/**
 * 微信支付回调
 * POST /api/callback/wechat-pay
 *
 * MVP阶段：简单Mock回调处理
 * 生产环境：验证微信签名、解析XML、更新订单状态
 */
export async function callback(req: Request, res: Response) {
  // MVP：Mock支付回调，直接设置订单为已支付
  // 真实环境需要验证微信签名
  const { out_trade_no, transaction_id, total_fee } = req.body;

  if (!out_trade_no) {
    res.set('Content-Type', 'text/xml');
    return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[缺少订单号]]></return_msg></xml>');
  }

  try {
    const order = await prisma.order.findUnique({
      where: { orderNo: out_trade_no },
    });

    if (!order) {
      res.set('Content-Type', 'text/xml');
      return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[订单不存在]]></return_msg></xml>');
    }

    if (order.status !== 'pending') {
      res.set('Content-Type', 'text/xml');
      return res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
    }

    // 更新订单状态为已支付
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'paid' },
      });

      await tx.paymentRecord.create({
        data: {
          orderId: order.id,
          transactionId: transaction_id || `mock_tx_${order.id}`,
          amount: order.amount,
          paymentTime: new Date(),
        },
      });
    });

    // 更新数据库库存计数
    await prisma.dailyStock.update({
      where: {
        ticketTypeId_date: {
          ticketTypeId: order.ticketTypeId,
          date: order.visitDate,
        },
      },
      data: { soldCount: { increment: order.quantity } },
    });

    // 删除Redis订单锁
    await removeOrderLock(String(order.id));

    res.set('Content-Type', 'text/xml');
    return res.send('<xml><return_code><![CDATA[SUCCESS]]></return_code><return_msg><![CDATA[OK]]></return_msg></xml>');
  } catch (err) {
    res.set('Content-Type', 'text/xml');
    return res.send('<xml><return_code><![CDATA[FAIL]]></return_code><return_msg><![CDATA[处理失败]]></return_msg></xml>');
  }
}

/**
 * MVP快捷接口：模拟支付成功（开发用）
 * POST /api/callback/wechat-pay/mock
 */
export async function mockPaySuccess(req: Request, res: Response) {
  const { orderNo } = req.body;
  if (!orderNo) return errorResponse(res, 1001, '缺少订单号');

  const order = await prisma.order.findUnique({ where: { orderNo } });
  if (!order) return errorResponse(res, 2001, '订单不存在');
  if (order.status !== 'pending') return errorResponse(res, 2002, '订单状态异常');

  await prisma.$transaction(async (tx) => {
    await tx.order.update({ where: { id: order.id }, data: { status: 'paid' } });
    await tx.paymentRecord.create({
      data: { orderId: order.id, transactionId: `mock_tx_${order.id}`, amount: order.amount, paymentTime: new Date() },
    });
    await tx.dailyStock.updateMany({
      where: { ticketTypeId: order.ticketTypeId, date: order.visitDate },
      data: { soldCount: { increment: order.quantity } },
    });
  });

  await removeOrderLock(String(order.id));
  return successResponse(res, null, '模拟支付成功');
}
