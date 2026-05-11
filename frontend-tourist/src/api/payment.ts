import api from '../utils/request'

export function wechatPay(orderId: number) {
  return api.post('/tourist/payment/wechat-pay', { orderId })
}

export function refundApply(orderId: number, reason?: string) {
  return api.post('/tourist/refund/apply', { orderId, reason })
}
