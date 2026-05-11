import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const openid = localStorage.getItem('openid')
  if (openid) {
    config.headers['X-OpenID'] = openid
  }
  return config
})

api.interceptors.response.use(
  (res) => {
    if (res.data.code === 0) return res.data
    throw new Error(res.data.message || '请求失败')
  },
  (err) => {
    console.error('[API]', err.message)
    throw err
  }
)

export default api
