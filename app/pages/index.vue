<script setup lang="ts">
const { currentUser, loadingUser, logout: performLogout, fetchUser } = useAuth()
const { showToast } = useToast()
const { confirm } = useConfirm()

async function handleLogout() {
  const isConfirmed = await confirm({
    title: '确认退出',
    message: '您确定要退出登录吗？退出后需要重新登录才能管理您的到期提醒项目。',
    confirmText: '确认退出',
    cancelText: '取消',
    danger: true
  })
  if (isConfirmed) {
    await performLogout()
  }
}

interface ExpirationItem {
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

const items = ref<ExpirationItem[]>([])
const isLoadingItems = ref(true)

// Search & Filter state
const searchQuery = ref('')
const selectedCategory = ref('all')
const sortBy = ref('expiry_asc')

// Modals state
const showAddEditModal = ref(false)
const editingItem = ref<ExpirationItem | null>(null)

// Carousel stats state and scrolling logic
const statsContainer = ref<HTMLElement | null>(null)
const currentStatIndex = ref(0)
const totalStats = 2
let autoScrollInterval: any = null

function startAutoScroll() {
  if (typeof window !== 'undefined' && window.innerWidth <= 640) {
    if (autoScrollInterval) clearInterval(autoScrollInterval)
    autoScrollInterval = setInterval(() => {
      if (!statsContainer.value) return
      currentStatIndex.value = (currentStatIndex.value + 1) % totalStats
      const maxScroll = statsContainer.value.scrollWidth - statsContainer.value.clientWidth
      statsContainer.value.scrollTo({
        left: currentStatIndex.value * maxScroll,
        behavior: 'smooth',
      })
    }, 4000)
  }
}

function stopAutoScroll() {
  if (autoScrollInterval) {
    clearInterval(autoScrollInterval)
    autoScrollInterval = null
  }
}

function handleStatsScroll(e: Event) {
  const container = e.target as HTMLElement
  if (!container) return
  const scrollLeft = container.scrollLeft
  const maxScroll = container.scrollWidth - container.clientWidth
  if (maxScroll > 0) {
    currentStatIndex.value = Math.round(scrollLeft / maxScroll)
  }
}

function scrollToStat(index: number) {
  if (!statsContainer.value) return
  currentStatIndex.value = index
  const maxScroll = statsContainer.value.scrollWidth - statsContainer.value.clientWidth
  statsContainer.value.scrollTo({
    left: index * maxScroll,
    behavior: 'smooth',
  })
}

onMounted(async () => {
  await fetchUser()
  if (!currentUser.value) {
    navigateTo('/login')
  }
  else {
    await loadExpirations()
  }
  startAutoScroll()
})

onUnmounted(() => {
  stopAutoScroll()
})

async function loadExpirations() {
  isLoadingItems.value = true
  try {
    const data = await $fetch<ExpirationItem[]>('/api/expirations')
    items.value = data
  }
  catch (error) {
    console.error(error)
    showToast('获取数据失败', 'error')
  }
  finally {
    isLoadingItems.value = false
  }
}

// Client-side search, category filter, and sorting
const filteredItems = computed(() => {
  let list = [...items.value]

  // Category filter
  if (selectedCategory.value !== 'all') {
    list = list.filter(item => item.category === selectedCategory.value)
  }

  // Keyword search
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase().trim()
    list = list.filter(
      item =>
        item.title.toLowerCase().includes(q)
        || (item.notes && item.notes.toLowerCase().includes(q)),
    )
  }

  // Sorting
  list.sort((a, b) => {
    if (sortBy.value === 'expiry_asc') {
      return a.expiryDate - b.expiryDate
    }
    else if (sortBy.value === 'expiry_desc') {
      return b.expiryDate - a.expiryDate
    }
    else if (sortBy.value === 'price_asc') {
      return a.price - b.price
    }
    else if (sortBy.value === 'price_desc') {
      return b.price - a.price
    }
    else if (sortBy.value === 'title_asc') {
      return a.title.localeCompare(b.title)
    }
    else if (sortBy.value === 'title_desc') {
      return b.title.localeCompare(a.title)
    }
    return 0
  })

  return list
})

// Statistics Computations
const activeCount = computed(() => items.value.length)

const urgentCount = computed(() => {
  return items.value.filter((item) => {
    const diff = item.expiryDate - Date.now()
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
    return days >= 0 && days <= 7
  }).length
})

const monthlyCosts = computed(() => {
  const sums: Record<string, number> = {}
  items.value.forEach((item) => {
    let monthlyValue = 0
    if (item.renewalCycle === 'monthly') {
      monthlyValue = item.price
    }
    else if (item.renewalCycle === 'yearly') {
      monthlyValue = item.price / 12
    }

    if (monthlyValue > 0) {
      sums[item.currency] = (sums[item.currency] || 0) + monthlyValue
    }
  })

  return (
    Object.entries(sums)
      .map(([curr, val]) => {
        const sym = curr === 'USD' ? '$' : '¥'
        return `${sym}${val.toFixed(2)}`
      })
      .join(' + ') || '¥0.00'
  )
})

const annualCosts = computed(() => {
  const sums: Record<string, number> = {}
  items.value.forEach((item) => {
    let annualValue = 0
    if (item.renewalCycle === 'monthly') {
      annualValue = item.price * 12
    }
    else if (item.renewalCycle === 'yearly') {
      annualValue = item.price
    }

    if (annualValue > 0) {
      sums[item.currency] = (sums[item.currency] || 0) + annualValue
    }
  })

  return (
    Object.entries(sums)
      .map(([curr, val]) => {
        const sym = curr === 'USD' ? '$' : '¥'
        return `${sym}${val.toFixed(2)}`
      })
      .join(' + ') || '¥0.00'
  )
})

interface FormPayload {
  id?: number
  title: string
  expiryDate: number
  category: string
  remindBeforeDays: number
  price: number
  currency: string
  renewalCycle: string
  autoRenew: number
  notes: string
}

// Add/Edit Form submission
async function handleFormSubmit(formPayload: FormPayload) {
  try {
    if (formPayload.id) {
      // Edit
      await $fetch('/api/expirations', {
        method: 'PUT',
        body: formPayload,
      })
      showToast('更新成功', 'success')
    }
    else {
      // Create
      await $fetch('/api/expirations', {
        method: 'POST',
        body: formPayload,
      })
      showToast('添加成功', 'success')
    }
    showAddEditModal.value = false
    editingItem.value = null
    await loadExpirations()
  }
  catch (error: unknown) {
    const err = error as { data?: { statusMessage?: string } }
    showToast(err.data?.statusMessage || '保存失败', 'error')
  }
}

function openEdit(item: ExpirationItem) {
  editingItem.value = { ...item }
  showAddEditModal.value = true
}

function openAdd() {
  editingItem.value = null
  showAddEditModal.value = true
}

async function openDelete(id: number) {
  const isConfirmed = await confirm({
    title: '确认删除？',
    message: '删除此提醒后，数据将无法恢复。是否继续？',
    confirmText: '删除',
    cancelText: '取消',
    danger: true
  })
  if (isConfirmed) {
    try {
      await $fetch('/api/expirations', {
        method: 'DELETE',
        body: { id },
      })
      showToast('删除成功', 'success')
      await loadExpirations()
    }
    catch (error: unknown) {
      const err = error as { data?: { statusMessage?: string } }
      showToast(err.data?.statusMessage || '删除失败', 'error')
    }
  }
}
</script>

<template>
  <div class="container has-header">
    <div class="app-bg-glow" />

    <!-- Full page authentication loader -->
    <div
      v-if="loadingUser || (!currentUser && !loadingUser)"
      style="display: flex; flex-direction: column; gap: 1rem; justify-content: center; align-items: center; min-height: 80vh;"
    >
      <svg
        class="animate-spin"
        xmlns="http://www.w3.org/2000/svg"
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--primary-color)"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
      ><line
        x1="12"
        y1="2"
        x2="12"
        y2="6"
      /><line
        x1="12"
        y1="18"
        x2="12"
        y2="22"
      /><line
        x1="4.93"
        y1="4.93"
        x2="7.76"
        y2="7.76"
      /><line
        x1="16.24"
        y1="16.24"
        x2="19.07"
        y2="19.07"
      /><line
        x1="2"
        y1="12"
        x2="6"
        y2="12"
      /><line
        x1="18"
        y1="12"
        x2="22"
        y2="12"
      /><line
        x1="4.93"
        y1="19.07"
        x2="7.76"
        y2="16.24"
      /><line
        x1="16.24"
        y1="7.76"
        x2="19.07"
        y2="4.93"
      /></svg>
      <div style="font-size: 1rem; font-weight: 600; color: var(--text-secondary);">
        正在安全加载...
      </div>
    </div>

    <template v-else-if="currentUser">
      <!-- Navigation Header -->
      <header class="glass-panel app-header">
        <NuxtLink
          to="/"
          class="brand"
        >
          <div
            class="brand-icon"
            style="display: flex; align-items: center; justify-content: center; color: white;"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            ><path d="M5 2h14M5 22h14M19 2v4a7 7 0 0 1-7 7 7 7 0 0 1-7-7V2M5 22v-4a7 7 0 0 1 7-7 7 7 0 0 1 7 7v4" /></svg>
          </div>
          <span class="brand-name">Subby</span>
        </NuxtLink>

        <div class="header-actions">
          <ThemeToggle />
          <NuxtLink
            to="/profile"
            class="user-badge"
            title="账户管理"
            style="color: var(--text-primary); text-decoration: none;"
          >
            <div class="user-avatar">
              {{ currentUser.username.substring(0, 1).toUpperCase() }}
            </div>
            <span>{{ currentUser.username }}</span>
          </NuxtLink>
          <button
            class="btn btn-secondary btn-icon-only"
            type="button"
            title="退出登录"
            style="display: inline-flex; align-items: center; justify-content: center;"
            @click="handleLogout"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </header>

      <!-- Analytics stats dashboard cards -->
      <section
        class="dashboard-stats"
        ref="statsContainer"
        @scroll="handleStatsScroll"
        @touchstart="stopAutoScroll"
        @touchend="startAutoScroll"
        @mouseenter="stopAutoScroll"
        @mouseleave="startAutoScroll"
      >
        <div class="glass-panel stat-card total">
          <div
            class="stat-icon"
            style="display: flex; align-items: center; justify-content: center; opacity: 0.8;"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            ><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
          </div>
          <span class="stat-label">生效中的提醒</span>
          <div class="stat-value">
            {{ activeCount }}
          </div>
          <span class="stat-subtext">全部到期监控项目</span>
        </div>

        <div
          class="glass-panel stat-card urgent"
          :class="{ urgent: urgentCount > 0 }"
        >
          <div
            class="stat-icon"
            style="display: flex; align-items: center; justify-content: center; opacity: 0.8;"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            ><circle
              cx="12"
              cy="12"
              r="10"
            /><line
              x1="12"
              y1="8"
              x2="12"
              y2="12"
            /><line
              x1="12"
              y1="16"
              x2="12.01"
              y2="16"
            /></svg>
          </div>
          <span class="stat-label">近期到期 (7天内)</span>
          <div class="stat-value">
            {{ urgentCount }}
          </div>
          <span class="stat-subtext">需要尽快处理或续费</span>
        </div>

        <div class="glass-panel stat-card">
          <div
            class="stat-icon"
            style="display: flex; align-items: center; justify-content: center; opacity: 0.8;"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            ><rect
              x="1"
              y="4"
              width="22"
              height="16"
              rx="2"
              ry="2"
            /><line
              x1="1"
              y1="10"
              x2="23"
              y2="10"
            /></svg>
          </div>
          <span class="stat-label">本月预估支出</span>
          <div
            class="stat-value"
            style="font-size: 1.5rem; word-break: break-all;"
          >
            {{ monthlyCosts }}
          </div>
          <span class="stat-subtext">折算每月订阅均摊</span>
        </div>

        <div class="glass-panel stat-card">
          <div
            class="stat-icon"
            style="display: flex; align-items: center; justify-content: center; opacity: 0.8;"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            ><line
              x1="18"
              y1="20"
              x2="18"
              y2="10"
            /><line
              x1="12"
              y1="20"
              x2="12"
              y2="4"
            /><line
              x1="6"
              y1="20"
              x2="6"
              y2="14"
            /></svg>
          </div>
          <span class="stat-label">本年预估支出</span>
          <div
            class="stat-value"
            style="font-size: 1.5rem; word-break: break-all;"
          >
            {{ annualCosts }}
          </div>
          <span class="stat-subtext">全部项目的年度总支出</span>
        </div>
      </section>

      <!-- Carousel Indicators (Mobile Only) -->
      <div class="stats-carousel-indicators">
        <span
          v-for="idx in totalStats"
          :key="idx"
          :class="['indicator-dot', { active: currentStatIndex === idx - 1 }]"
          @click="scrollToStat(idx - 1)"
        />
      </div>

      <!-- Filtering controls & adding button -->
      <section class="control-bar">
        <div class="search-filter-group">
          <!-- Search input -->
          <div class="search-input-wrapper">
            <span
              class="search-icon"
              style="display: flex; align-items: center;"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              ><circle
                cx="11"
                cy="11"
                r="8"
              /><line
                x1="21"
                y1="21"
                x2="16.65"
                y2="16.65"
              /></svg>
            </span>
            <input
              v-model="searchQuery"
              type="text"
              class="form-input search-input"
              placeholder="搜索名称或备注..."
            >
          </div>

          <!-- Category filter tabs -->
          <div class="category-tabs">
            <button
              class="cat-tab"
              :class="{ active: selectedCategory === 'all' }"
              type="button"
              @click="selectedCategory = 'all'"
            >
              全部
            </button>
            <button
              class="cat-tab"
              :class="{ active: selectedCategory === 'subscription' }"
              type="button"
              style="display: inline-flex; align-items: center; gap: 0.25rem;"
              @click="selectedCategory = 'subscription'"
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
              <span>订阅</span>
            </button>
            <button
              class="cat-tab"
              :class="{ active: selectedCategory === 'domain' }"
              type="button"
              style="display: inline-flex; align-items: center; gap: 0.25rem;"
              @click="selectedCategory = 'domain'"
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
              <span>域名</span>
            </button>
            <button
              class="cat-tab"
              :class="{ active: selectedCategory === 'hosting' }"
              type="button"
              style="display: inline-flex; align-items: center; gap: 0.25rem;"
              @click="selectedCategory = 'hosting'"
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
              <span>服务器</span>
            </button>
            <button
              class="cat-tab"
              :class="{ active: selectedCategory === 'other' }"
              type="button"
              style="display: inline-flex; align-items: center; gap: 0.25rem;"
              @click="selectedCategory = 'other'"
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
              ><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
              <span>其它</span>
            </button>
          </div>
        </div>

        <!-- Sort and add -->
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <select
            v-model="sortBy"
            class="sort-select"
          >
            <option value="expiry_asc">
              到期日由近到远
            </option>
            <option value="expiry_desc">
              到期日由远到近
            </option>
            <option value="price_desc">
              价格由高到低
            </option>
            <option value="price_asc">
              价格由低到高
            </option>
            <option value="title_asc">
              字母 A-Z
            </option>
          </select>

          <button
            class="btn btn-primary"
            type="button"
            style="display: inline-flex; align-items: center; gap: 0.375rem;"
            @click="openAdd"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
            ><line
              x1="12"
              y1="5"
              x2="12"
              y2="19"
            /><line
              x1="5"
              y1="12"
              x2="19"
              y2="12"
            /></svg>
            <span>添加提醒</span>
          </button>
        </div>
      </section>

      <!-- Main grid cards -->
      <section v-if="isLoadingItems">
        <div
          style="display: flex; flex-direction: column; gap: 0.75rem; align-items: center; justify-content: center; padding: 4rem; color: var(--text-secondary);"
        >
          <svg
            class="animate-spin"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          ><line
            x1="12"
            y1="2"
            x2="12"
            y2="6"
          /><line
            x1="12"
            y1="18"
            x2="12"
            y2="22"
          /><line
            x1="4.93"
            y1="4.93"
            x2="7.76"
            y2="7.76"
          /><line
            x1="16.24"
            y1="16.24"
            x2="19.07"
            y2="19.07"
          /><line
            x1="2"
            y1="12"
            x2="6"
            y2="12"
          /><line
            x1="18"
            y1="12"
            x2="22"
            y2="12"
          /></svg>
          <div>正在拉取最新的数据中...</div>
        </div>
      </section>

      <section v-else-if="filteredItems.length > 0">
        <div class="expirations-grid">
          <ExpirationCard
            v-for="item in filteredItems"
            :key="item.id"
            :item="item"
            @refresh="loadExpirations"
            @edit="openEdit"
            @delete="openDelete"
          />
        </div>
      </section>

      <!-- Empty state layout -->
      <section
        v-else
        class="glass-panel empty-state"
      >
        <div
          class="empty-icon"
          style="margin-bottom: 0.5rem; display: flex; align-items: center; justify-content: center;"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="60"
            height="60"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--primary-color)"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          ><path d="M4.5 16.5c-1.5 1.25-2.5 3.5-2.5 3.5s2.25-1 3.5-2.5M19.5 4.5c1.5-1.25 2.5-3.5 2.5-3.5s-2.25 1-3.5 2.5M14 2c-3.6 0-6.6 2.3-7.6 5.5l10.1 10.1C19.7 16.6 22 13.6 22 10c0-4.4-3.6-8-8-8zM2 22s2.25-2.25 5.5-3.5L3.5 14.5C2.25 17.75 2 22 2 22z" /></svg>
        </div>
        <div>
          <h3 class="empty-title">
            这里空空如也
          </h3>
          <p class="empty-desc">
            {{ searchQuery || selectedCategory !== 'all' ? '未找到匹配搜索条件的到期项目，换个关键词试试？' : '你还没有添加任何到期提醒项目。点击上方或下方的按钮添加一个吧！' }}
          </p>
        </div>
        <button
          v-if="!searchQuery && selectedCategory === 'all'"
          class="btn btn-primary"
          type="button"
          style="display: inline-flex; align-items: center; gap: 0.375rem;"
          @click="openAdd"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          ><line
            x1="12"
            y1="5"
            x2="12"
            y2="19"
          /><line
            x1="5"
            y1="12"
            x2="19"
            y2="12"
          /></svg>
          <span>添加第一个提醒</span>
        </button>
      </section>

      <!-- Create / Edit overlay modal -->
      <div
        v-if="showAddEditModal"
        class="modal-overlay"
      >
        <div class="glass-panel modal-content">
          <div class="modal-header">
            <h3 class="modal-title">
              {{ editingItem ? '编辑到期提醒' : '新增到期提醒' }}
            </h3>
            <button
              class="modal-close"
              type="button"
              @click="showAddEditModal = false"
            >
              &times;
            </button>
          </div>
          <ExpirationForm
            :item="editingItem || undefined"
            @cancel="showAddEditModal = false"
            @submit="handleFormSubmit"
          />
        </div>
      </div>

    </template>
  </div>
</template>
