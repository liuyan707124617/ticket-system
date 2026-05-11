import api from '../utils/request'

export function createOrder(data: { ticketTypeId: number; visitDate: string; quantity: number }) {
  return api.post('/tourist/order/create', data)
}

export function getCurrentOrder() {
  return api.get('/tourist/order/current')
}

export function getOrderHistory(params?: { page?: number; pageSize?: number; status?: string }) {
  return api.get('/tourist/order/history', { params })
}

export function getPendingOrder() {
  return api.get('/tourist/order/pending')
}

export function getQrCode(orderId: number) {
  return api.get('/tourist/order/qrcode', { params: { orderId } })
}
