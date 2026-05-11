<template>
  <div class="buy-page">
    <h2>购票</h2>

    <div class="card">
      <label>游玩日期</label>
      <input type="date" v-model="visitDate" :min="today" />
    </div>

    <div class="card">
      <label>购票数量</label>
      <div class="quantity">
        <button @click="quantity = Math.max(1, quantity - 1)">-</button>
        <span>{{ quantity }}</span>
        <button @click="quantity = Math.min(5, quantity + 1)">+</button>
      </div>
    </div>

    <div class="total">
      <span>合计</span>
      <span class="amount">¥{{ quantity * 80 }}</span>
    </div>

    <button class="btn-pay" @click="handlePayment" :disabled="loading">
      {{ loading ? '处理中...' : '立即支付' }}
    </button>

    <!-- 微信支付弹窗 -->
    <div class="pay-modal" v-if="showPayModal">
      <div class="pay-content">
        <div class="pay-header">
          <svg width="40" height="40" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="18" fill="#07C160"/>
            <text x="20" y="26" text-anchor="middle" fill="white" font-size="16">微</text>
          </svg>
          <h3>微信支付</h3>
        </div>
        <div class="pay-amount">¥{{ quantity * 80 }}</div>
        <div class="pay-status">{{ payStatusText }}</div>
        <div class="pay-info">
          <p>成人票 × {{ quantity }}</p>
          <p>游玩日期：{{ visitDate }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { createOrder } from '../api/order'
import { wechatPay } from '../api/payment'

const router = useRouter()
const today = new Date().toISOString().slice(0, 10)
const visitDate = ref(today)
const quantity = ref(1)
const loading = ref(false)
const showPayModal = ref(false)
const payStatus = ref('')
const createdOrderId = ref(0)

const payStatusText = computed(() => {
  if (payStatus.value === 'preparing') return '正在创建订单...'
  if (payStatus.value === 'paying') return '正在调起微信支付...'
  if (payStatus.value === 'success') return '支付成功！'
  return ''
})

async function handlePayment() {
  loading.value = true
  try {
    // 创建订单
    payStatus.value = 'preparing'
    showPayModal.value = true
    const res: any = await createOrder({ ticketTypeId: 1, visitDate: visitDate.value, quantity: quantity.value })
    createdOrderId.value = res.data.orderId

    // 获取支付参数
    payStatus.value = 'paying'
    await wechatPay(res.data.orderId)

    // 模拟支付成功
    await new Promise(r => setTimeout(r, 1500))
    payStatus.value = 'success'
    await new Promise(r => setTimeout(r, 1000))
    router.push('/success')
  } catch (err: any) {
    alert(err.message || '支付失败')
    showPayModal.value = false
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.buy-page { padding: 16px; }
h2 { font-size: 20px; margin-bottom: 20px; }
.card { background: white; border-radius: 12px; padding: 16px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; }
.card label { font-size: 16px; font-weight: 500; }
input[type="date"] { border: 1px solid #ddd; padding: 8px 12px; border-radius: 6px; font-size: 14px; }
.quantity { display: flex; align-items: center; gap: 16px; }
.quantity button { width: 36px; height: 36px; border: 1px solid #ddd; border-radius: 6px; background: white; font-size: 18px; cursor: pointer; }
.quantity span { font-size: 18px; min-width: 30px; text-align: center; }
.total { display: flex; justify-content: space-between; padding: 16px; font-size: 16px; }
.amount { font-size: 24px; color: #FF6B6B; font-weight: 700; }
.btn-pay { width: 100%; background: #2E7D32; color: white; border: none; padding: 14px; border-radius: 8px; font-size: 16px; margin-top: 12px; cursor: pointer; }
.btn-pay:disabled { opacity: 0.6; }
.pay-modal { position: fixed; inset: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; }
.pay-content { background: white; border-radius: 16px; padding: 30px; width: 85%; max-width: 320px; text-align: center; }
.pay-header { display: flex; align-items: center; gap: 10px; justify-content: center; margin-bottom: 20px; }
.pay-amount { font-size: 36px; color: #333; font-weight: 700; margin-bottom: 16px; }
.pay-status { color: #666; font-size: 14px; margin-bottom: 16px; }
.pay-info { text-align: left; font-size: 13px; color: #999; border-top: 1px solid #eee; padding-top: 12px; }
</style>
