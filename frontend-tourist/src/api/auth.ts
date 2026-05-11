import api from '../utils/request'

export function login(code: string, phone?: string) {
  return api.post('/tourist/auth/login', { code, phone })
}

export function getHome() {
  return api.get('/tourist/home')
}

export function getStock(date: string, ticketTypeId: number) {
  return api.get(`/tourist/stock/${date}/${ticketTypeId}`)
}
