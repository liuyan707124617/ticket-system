<template>
  <div class="order-page">
    <h2>我的订单</h2>

    <div class="qrcode-section" v-if="paidOrder">
      <h3>核销码</h3>
      <div class="qrcode-display">
        <svg width="200" height="200" viewBox="0 0 200 200">
          <rect width="200" height="200" fill="white"/>
          <rect x="20" y="20" width="40" height="40" fill="#333"/>
          <rect x="140" y="20" width="40" height="40" fill="#333"/>
          <rect x="20" y="140" width="40" height="40" fill="#333"/>
          <rect x="30" y="30" width="20" height="20" fill="white"/>
          <rect x="150" y="30" width="20" height="20" fill="white"/>
          <rect x="30" y="150" width="20" height="20" fill="white"/>
          <rect x="80" y="80" width="40" height="40" fill="#333"/>
        </svg>
        <p class="qrcode-hash">{{ qrCode.slice(0, 8) }}...</p>
        <p class="refresh-tip">每30秒自动刷新</p>
      </div>
      <button class="btn-refund" @click="handleRefund" v-if="paidOrder.status === 'paid'">申请退票</button>
    </div>

    <div class="order-list">
      <h3>历史订单</h3>
      <div class="order-item" v-for="o in orders" :key="o.orderId">
        <div class="order-main">
          <span class="name">{{ o.ticketTypeName }} × {{ o.quantity }}</span>
          <span class="amount">¥{{ o.amount }}</span>
        </div>
        <div class="order-sub">
          <span>{{ o.visitDate }}</span>
          <span :class="'status-' + o.status">{{ statusLabel(o.status) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getOrderHistory, getQrCode } from '../api/order'
import { refundApply } from '../api/payment'

const paidOrder = ref<any>(null)
const qrCode = ref('')
const orders = ref<any[]>([])

function statusLabel(s: string) {
  const map: Record<string, string> = { paid: '已支付', verified: '已核销', cancelled: '已取消', refunded: '已退款' }
  return map[s] || s
}

async function handleRefund() {
  if (!paidOrder.value) return
  if (!confirm('确定要申请退票吗？')) return
  try {
    await refundApply(paidOrder.value.orderId)
    alert('退票申请已提交')
    loadOrders()
  } catch (err: any) {
    alert(err.message || '退票失败')
  }
}

async function loadOrders() {
  try {
    const res: any = await getOrderHistory({ page: 1, pageSize: 20 })
    orders.value = res.data.list
    paidOrder.value = res.data.list.find((o: any) => o.status === 'paid') || null
    if (paidOrder.value) {
      const qr: any = await getQrCode(paidOrder.value.orderId)
      qrCode.value = qr.data.qrCodeHash
    }
  } catch {
    // 无订单
  }
}

onMounted(loadOrders)
</script>

<style scoped>
.order-page { padding: 16px; }
h2 { font-size: 20px; margin-bottom: 20px; }
h3 { font-size: 16px; margin-bottom: 12px; color: #666; }
.qrcode-section { background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; text-align: center; }
.qrcode-display { background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 12px 0; }
.qrcode-hash { font-size: 12px; color: #999; margin-top: 8px; }
.refresh-tip { font-size: 11px; color: #ccc; }
.btn-refund { background: white; color: #FF6B6B; border: 1px solid #FF6B6B; padding: 8px 20px; border-radius: 6px; cursor: pointer; margin-top: 8px; }
.order-list { background: white; border-radius: 12px; padding: 16px; }
.order-item { padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
.order-item:last-child { border-bottom: none; }
.order-main { display: flex; justify-content: space-between; font-size: 15px; font-weight: 500; }
.order-sub { display: flex; justify-content: space-between; font-size: 12px; color: #999; margin-top: 4px; }
.status-paid { color: #2E7D32; }
.status-verified { color: #666; }
.status-cancelled { color: #999; }
.status-refunded { color: #FF6B6B; }
</style>
