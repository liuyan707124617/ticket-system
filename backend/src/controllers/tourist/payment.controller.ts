import { Request, Response } from 'express';
import { prisma } from '../../config/database';
import { successResponse, errorResponse } from '../../utils/response';

/**
 * 调起微信支付（获取支付参数）
 * POST /api/tourist/payment/wechat-pay
 *
 * MVP阶段：Mock支付参数
 * 生产环境：调用 wechatpay-node-v3 SDK 统一下单
 */
export async function wechatPay(req: Request, res: Response) {
  const openid = (req as any).openid;
  const { orderId } = req.body;

  if (!orderId) {
    return errorResponse(res, 1001, '缺少订单ID');
  }

  const user = await prisma.user.findUnique({ where: { openid } });
  if (!user) return errorResponse(res, 1002, '用户不存在');

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
  });

  if (!order) return errorResponse(res, 2001, '订单不存在');
  if (order.status !== 'pending') return errorResponse(res, 2002, '订单状态异常，无法支付');

  // MVP：Mock支付参数
  return successResponse(res, {
    appId: process.env.WECHAT_APP_ID || 'wx_mock',
    timeStamp: String(Math.floor(Date.now() / 1000)),
    nonceStr: 'mock_nonce_str',
    package: `prepay_id=wx_mock_${order.id}`,
    signType: 'RSA',
    paySign: 'mock_pay_sign',
  });
}
