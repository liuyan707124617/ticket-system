import api from '../utils/request'

export function getOrders(params: any) {
  return api.get('/admin/orders', { params }) as Promise<{ code: number; data: { total: number; list: any[]; summary: any } }>
}

export function getOrderDetail(id: number) {
  return api.get(`/admin/orders/${id}`) as Promise<{ code: number; data: any }>
}

export function refundOrder(id: number, data: { refundAmount: number; reason: string }) {
  return api.post(`/admin/orders/${id}/refund`, data) as Promise<{ code: number }>
}
