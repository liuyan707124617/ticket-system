<template>
  <div class="home-page">
    <header class="header">
      <svg width="32" height="32" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r="38" fill="#2E7D32"/>
        <text x="40" y="48" text-anchor="middle" fill="white" font-size="28">景</text>
      </svg>
      <span class="title">青山绿水景区</span>
      <router-link to="/order" class="order-link">我的订单</router-link>
    </header>

    <div class="pending-order" v-if="pendingOrder">
      <p>您有待支付订单：{{ pendingOrder.ticketTypeName }} × {{ pendingOrder.quantity }} ¥{{ pendingOrder.totalPrice }}</p>
      <p class="countdown">剩余 {{ pendingOrder.remainingSeconds }}s</p>
      <button @click="router.push('/buy')">立即支付</button>
    </div>

    <div class="ticket-card">
      <h2>{{ ticketTypes[0]?.name || '成人票' }}</h2>
      <div class="price">¥{{ ticketTypes[0]?.basePrice || 80 }}<span>/人</span></div>
      <div class="stock" :class="stockClass">
        {{ stockText }}
      </div>
      <button class="btn-buy" @click="router.push('/buy')">立即购票</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getHome } from '../api/auth'

const router = useRouter()
const ticketTypes = ref<any[]>([])
const stockStatus = ref<any>(null)
const pendingOrder = ref<any>(null)

const stockClass = computed(() => {
  if (!stockStatus.value) return 'stock-normal'
  return `stock-${stockStatus.value.status}`
})

const stockText = computed(() => {
  if (!stockStatus.value) return '库存充足'
  const s = stockStatus.value
  return `剩余${s.remainingStock}张`
})

onMounted(async () => {
  try {
    const res: any = await getHome()
    ticketTypes.value = res.data.ticketTypes || []
    const today = new Date().toISOString().slice(0, 10)
    stockStatus.value = res.data.stockStatus?.[today] || null
    pendingOrder.value = res.data.pendingOrder || null
  } catch {
    ticketTypes.value = [{ id: 1, name: '成人票', basePrice: 80 }]
  }
})
</script>

<style scoped>
.home-page { padding: 16px; }
.header { display: flex; align-items: center; gap: 10px; padding: 12px 0; }
.title { font-size: 18px; font-weight: 600; }
.order-link { margin-left: auto; color: #2E7D32; text-decoration: none; }
.pending-order { background: #FFF3E0; padding: 12px; border-radius: 8px; margin-bottom: 16px; display: flex; align-items: center; gap: 12px; }
.pending-order p { flex: 1; font-size: 14px; }
.pending-order .countdown { color: #FF6B6B; font-weight: 600; }
.pending-order button { background: #FF6B6B; color: white; border: none; padding: 6px 12px; border-radius: 4px; }
.ticket-card { background: white; border-radius: 12px; padding: 24px; box-shadow: 0 2px 12px rgba(0,0,0,0.08); }
.ticket-card h2 { font-size: 18px; margin-bottom: 8px; }
.price { font-size: 32px; color: #FF6B6B; font-weight: 700; margin-bottom: 12px; }
.price span { font-size: 14px; color: #999; font-weight: 400; }
.stock { font-size: 14px; color: #666; margin-bottom: 20px; }
.stock-warning { color: #FF9800; }
.stock-critical { color: #FF6B6B; }
.stock-sold_out { color: #999; }
.btn-buy { width: 100%; background: #2E7D32; color: white; border: none; padding: 14px; border-radius: 8px; font-size: 16px; cursor: pointer; }
</style>
