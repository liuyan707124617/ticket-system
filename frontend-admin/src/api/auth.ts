import api from '../utils/request'

export function getCaptcha() {
  return api.get('/admin/auth/captcha') as Promise<{ code: number; data: { captchaId: string; captchaImage: string } }>
}

export function login(username: string, password: string, captcha: string, captchaId: string) {
  return api.post('/admin/auth/login', { username, password, captcha, captchaId }) as Promise<{ code: number; data: any }>
}

export function logout() {
  return api.post('/admin/auth/logout') as Promise<{ code: number }>
}
