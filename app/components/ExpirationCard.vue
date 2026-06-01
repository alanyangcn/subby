<script setup lang="ts">
const props = defineProps<{
  item: {
    id: number
    title: string
    expiryDate: number
    category: string
    remindBeforeDays: number
    price: number
    currency: string
    renewalCycle: string
    autoRenew: number
    notes: string
    createdAt: number
    updatedAt: number
  }
}>()

const emit = defineEmits<{
  (e: 'refresh'): void
  (e: 'edit', item: typeof props.item): void
  (e: 'delete', id: number): void
}>()

const { showToast } = useToast()
const isRenewing = ref(false)

// Calculate days remaining
const daysLeft = computed(() => {
  const diffTime = props.item.expiryDate - Date.now()
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
})

// Visual class based on urgency
const urgencyClass = computed(() => {
  const days = daysLeft.value
  if (days < 0) return 'expired'
  if (days <= 7) return 'urgent'
  if (days <= 30) return 'warning'
  return 'safe'
})

// Progress percentage representation
const progressPercent = computed(() => {
  const days = daysLeft.value
  if (days <= 0) return 0

  let cycleDays = 30 // default monthly
  if (props.item.renewalCycle === 'yearly') {
    cycleDays = 365
  }
  else if (props.item.renewalCycle === 'once') {
    // If it's a one-time thing, base progress on time since creation, or default to 30
    const totalDuration = props.item.expiryDate - props.item.createdAt
    if (totalDuration > 0) {
      const elapsed = Date.now() - props.item.createdAt
      return Math.max(0, Math.min(100, 100 - (elapsed / totalDuration) * 100))
    }
    cycleDays = 30
  }

  return Math.max(0, Math.min(100, (days / cycleDays) * 100))
})

// Display text for category
const categoryText = computed(() => {
  switch (props.item.category) {
    case 'subscription': return '订阅服务'
    case 'domain': return '域名续费'
    case 'hosting': return '云服务器'
    default: return '其它提醒'
  }
})

// Format currency
const currencySymbol = computed(() => {
  return props.item.currency === 'USD' ? '$' : '¥'
})

// Format renewal cycle
const cycleText = computed(() => {
  switch (props.item.renewalCycle) {
    case 'monthly': return '月'
    case 'yearly': return '年'
    case 'once': return '一次性'
    default: return ''
  }
})

async function handleQuickRenew() {
  if (isRenewing.value) return
  isRenewing.value = true

  try {
    await $fetch('/api/expirations/renew', {
      method: 'POST',
      body: { id: props.item.id },
    })
    showToast(`"${props.item.title}" 续期成功！`, 'success')
    emit('refresh')
  }
  catch (error: unknown) {
    const err = error as { data?: { statusMessage?: string } }
    showToast(err.data?.statusMessage || '续期失败', 'error')
  }
  finally {
    isRenewing.value = false
  }
}
</script>

<template>
  <div class="glass-panel exp-card">
    <!-- Category Badge -->
    <span
      :class="['exp-category-badge', `cat-${props.item.category}`]"
      style="display: inline-flex; align-items: center; gap: 0.25rem;"
    >
      <svg
        v-if="props.item.category === 'subscription'"
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      ><rect
        x="2"
        y="3"
        width="20"
        height="14"
        rx="2"
        ry="2"
      /><line
        x1="8"
        y1="21"
        x2="16"
        y2="21"
      /><line
        x1="12"
        y1="17"
        x2="12"
        y2="21"
      /></svg>
      <svg
        v-else-if="props.item.category === 'domain'"
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      ><circle
        cx="12"
        cy="12"
        r="10"
      /><line
        x1="2"
        y1="12"
        x2="22"
        y2="12"
      /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
      <svg
        v-else-if="props.item.category === 'hosting'"
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      ><rect
        x="2"
        y="2"
        width="20"
        height="8"
        rx="2"
        ry="2"
      /><rect
        x="2"
        y="14"
        width="20"
        height="8"
        rx="2"
        ry="2"
      /><line
        x1="6"
        y1="6"
        x2="6.01"
        y2="6"
      /><line
        x1="6"
        y1="18"
        x2="6.01"
        y2="18"
      /></svg>
      <svg
        v-else
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      ><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
      {{ categoryText }}
    </span>

    <!-- Card Title -->
    <h3
      class="exp-title"
      :title="props.item.title"
    >
      {{ props.item.title }}
    </h3>

    <!-- Price Section -->
    <div class="exp-price">
      {{ currencySymbol }}{{ props.item.price.toFixed(2) }}
      <span class="exp-price-subtext">
        / {{ cycleText }}
      </span>
    </div>

    <!-- Timeline & Progress bar -->
    <div>
      <div class="exp-timeline-label">
        <span>到期进度</span>
        <span :class="['exp-days-left', `status-${urgencyClass}`]">
          <template v-if="daysLeft < 0">已过期 {{ Math.abs(daysLeft) }} 天</template>
          <template v-else-if="daysLeft === 0">今天到期</template>
          <template v-else>剩余 {{ daysLeft }} 天</template>
        </span>
      </div>

      <div class="exp-progress-bar">
        <div
          :class="['exp-progress-fill', `bg-${urgencyClass}`]"
          :style="{ width: `${progressPercent}%` }"
        />
      </div>
    </div>

    <!-- Dates Info -->
    <div
      class="exp-dates"
      style="display: flex; align-items: center; gap: 0.375rem;"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        style="opacity: 0.7;"
      ><rect
        x="3"
        y="4"
        width="18"
        height="18"
        rx="2"
        ry="2"
      /><line
        x1="16"
        y1="2"
        x2="16"
        y2="6"
      /><line
        x1="8"
        y1="2"
        x2="8"
        y2="6"
      /><line
        x1="3"
        y1="10"
        x2="21"
        y2="10"
      /></svg>
      到期日: {{ new Date(props.item.expiryDate).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' }) }}
    </div>

    <!-- Action Buttons -->
    <div class="exp-actions">
      <!-- Left actions: Renew -->
      <button
        v-if="props.item.renewalCycle !== 'once'"
        class="quick-renew-btn"
        type="button"
        :disabled="isRenewing"
        style="display: inline-flex; align-items: center; gap: 0.25rem;"
        @click="handleQuickRenew"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        ><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" /></svg>
        <span>{{ isRenewing ? '正在续期...' : '快速续期' }}</span>
      </button>
      <div v-else />

      <!-- Right actions: Edit, Delete -->
      <div class="exp-action-group">
        <button
          class="btn btn-text btn-icon-only"
          type="button"
          title="编辑"
          style="display: inline-flex; align-items: center; justify-content: center;"
          @click="emit('edit', props.item)"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          ><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
        </button>
        <button
          class="btn btn-text btn-icon-only"
          type="button"
          title="删除"
          style="color: var(--accent-error); display: inline-flex; align-items: center; justify-content: center;"
          @click="emit('delete', props.item.id)"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          ><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><line
            x1="10"
            y1="11"
            x2="10"
            y2="17"
          /><line
            x1="14"
            y1="11"
            x2="14"
            y2="17"
          /></svg>
        </button>
      </div>
    </div>
  </div>
</template>
