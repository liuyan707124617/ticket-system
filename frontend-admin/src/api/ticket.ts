import api from '../utils/request'

export function getTicketTypes() {
  return api.get('/admin/ticket-types') as Promise<{ code: number; data: { list: any[] } }>
}

export function updateTicketType(id: number, data: any) {
  return api.put(`/admin/ticket-types/${id}`, data) as Promise<{ code: number }>
}

export function getStock(date: string, ticketTypeId: number) {
  return api.get(`/admin/stock/${date}/${ticketTypeId}`) as Promise<{ code: number; data: any }>
}

export function setStock(data: { ticketTypeId: number; date: string; totalStock: number }) {
  return api.put('/admin/stock', data) as Promise<{ code: number }>
}
