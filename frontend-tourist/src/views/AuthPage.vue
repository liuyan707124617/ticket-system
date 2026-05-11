<template>
  <div class="auth-page">
    <div class="logo">
      <svg width="80" height="80" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r="38" fill="#2E7D32"/>
        <text x="40" y="48" text-anchor="middle" fill="white" font-size="28">景</text>
      </svg>
    </div>
    <h1>青山绿水景区</h1>
    <p class="subtitle">国家4A级旅游景区</p>
    <button class="btn-primary" @click="handleLogin" :disabled="loading">
      {{ loading ? '授权中...' : '微信授权登录' }}
    </button>
    <p class="tips">授权即表示同意用户协议和隐私政策</p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { login } from '../api/auth'
import { useUserStore } from '../store'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)

async function handleLogin() {
  loading.value = true
  try {
    const res = await login('mock_' + Date.now()) as any
    userStore.setUserInfo(res.data.openid, res.data.phone || '')
    router.push('/home')
  } catch (err: any) {
    alert(err.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background: linear-gradient(135deg, #2E7D32, #4CAF50); color: white; padding: 40px; }
.logo { margin-bottom: 20px; }
h1 { font-size: 24px; margin-bottom: 8px; }
.subtitle { font-size: 14px; opacity: 0.8; margin-bottom: 60px; }
.btn-primary { background: white; color: #2E7D32; border: none; padding: 14px 60px; border-radius: 25px; font-size: 16px; font-weight: 600; cursor: pointer; }
.btn-primary:disabled { opacity: 0.6; }
.tips { font-size: 12px; opacity: 0.6; margin-top: 20px; }
</style>
