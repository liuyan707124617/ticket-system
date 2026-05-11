<template>
  <div class="success-page">
    <div class="checkmark">
      <svg width="60" height="60" viewBox="0 0 60 60">
        <circle cx="30" cy="30" r="28" fill="#2E7D32"/>
        <path d="M18 30 L26 38 L42 22" stroke="white" stroke-width="4" fill="none" stroke-linecap="round"/>
      </svg>
    </div>
    <h2>支付成功</h2>
    <div class="order-info" v-if="order">
      <p><span>订单号</span><span>{{ order.orderNo }}</span></p>
      <p><span>票种</span><span>{{ order.ticketTypeName }} × {{ order.quantity }}</span></p>
      <p><span>游玩日期</span><span>{{ order.visitDate }}</span></p>
      <p><span>金额</span><span class="amount">¥{{ order.amount }}</span></p>
    </div>
    <div class="actions">
      <button class="btn-primary" @click="router.push('/order')">查看订单</button>
      <button class="btn-secondary" @click="router.push('/home')">返回首页</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getCurrentOrder } from '../api/order'

const router = useRouter()
const order = ref<any>(null)

onMounted(async () => {
  try {
    const res: any = await getCurrentOrder()
    order.value = res.data
  } catch {
    // 无订单信息，显示默认
  }
})
</script>

<style scoped>
.success-page { min-height: 100vh; display: flex; flex-direction: column; align-items: center; padding: 40px 20px; }
.checkmark { margin-bottom: 16px; }
h2 { font-size: 22px; margin-bottom: 30px; }
.order-info { background: white; border-radius: 12px; padding: 20px; width: 100%; max-width: 360px; margin-bottom: 30px; }
.order-info p { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f0f0f0; font-size: 14px; }
.order-info p:last-child { border-bottom: none; }
.order-info .amount { color: #FF6B6B; font-weight: 600; }
.actions { display: flex; gap: 12px; width: 100%; max-width: 360px; }
.btn-primary { flex: 1; background: #2E7D32; color: white; border: none; padding: 14px; border-radius: 8px; font-size: 16px; cursor: pointer; }
.btn-secondary { flex: 1; background: white; color: #2E7D32; border: 1px solid #2E7D32; padding: 14px; border-radius: 8px; font-size: 16px; cursor: pointer; }
</style>
