<script setup lang="ts">
const { toasts, removeToast } = useToast()
const { fetchUser } = useAuth()

onMounted(async () => {
  await fetchUser()
})

useSeoMeta({
  title: 'Subby - 倒数日与到期提醒',
  description: '一个优雅的轻量级订阅服务和域名过期时间管理面板。',
})
</script>

<template>
  <div>
    <NuxtPage />

    <!-- Toast Notifications Portal -->
    <div class="toast-container">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        :class="['toast', toast.type]"
        style="cursor: pointer;"
        @click="removeToast(toast.id)"
      >
        <span v-if="toast.type === 'success'">✔️</span>
        <span v-else-if="toast.type === 'error'">❌</span>
        <span v-else>ℹ️</span>
        <span>{{ toast.message }}</span>
      </div>
    </div>

    <!-- Global Confirmation Dialog -->
    <ConfirmModal />
  </div>
</template>
