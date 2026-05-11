import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUserStore = defineStore('user', () => {
  const openid = ref<string>(localStorage.getItem('openid') || '')
  const phone = ref<string>(localStorage.getItem('phone') || '')

  function setUserInfo(oid: string, ph: string) {
    openid.value = oid
    phone.value = ph
    localStorage.setItem('openid', oid)
    localStorage.setItem('phone', ph)
  }

  function clearUserInfo() {
    openid.value = ''
    phone.value = ''
    localStorage.removeItem('openid')
    localStorage.removeItem('phone')
  }

  return { openid, phone, setUserInfo, clearUserInfo }
})
