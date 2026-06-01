<script setup lang="ts">
const { currentUser, fetchUser } = useAuth()
const { showToast } = useToast()
const { confirm } = useConfirm()

const oldPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const isUpdating = ref(false)

const isDeleting = ref(false)

onMounted(async () => {
  await fetchUser()
  if (!currentUser.value) {
    navigateTo('/login')
  }
})

async function handleUpdatePassword() {
  if (isUpdating.value) return

  if (!oldPassword.value || !newPassword.value || !confirmPassword.value) {
    showToast('请填写所有密码字段', 'error')
    return
  }

  if (newPassword.value !== confirmPassword.value) {
    showToast('两次输入的新密码不一致', 'error')
    return
  }

  if (newPassword.value.length < 6) {
    showToast('新密码长度不能少于 6 位', 'error')
    return
  }

  isUpdating.value = true

  try {
    await $fetch('/api/auth/update', {
      method: 'PUT',
      body: {
        oldPassword: oldPassword.value,
        newPassword: newPassword.value,
        confirmPassword: confirmPassword.value,
      },
    })
    showToast('密码修改成功', 'success')
    oldPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
  }
  catch (error: unknown) {
    const err = error as { data?: { statusMessage?: string } }
    showToast(err.data?.statusMessage || '密码修改失败', 'error')
  }
  finally {
    isUpdating.value = false
  }
}

async function handleDeleteAccount() {
  if (isDeleting.value) return

  const isConfirmed = await confirm({
    title: '确认注销账号？',
    message: `您正在请求注销用户账号：${currentUser.value?.username || ''}。注销后，您的所有提醒日数据均会被永久清除，您也将被强制登出。此操作不可恢复！`,
    confirmText: '确认注销',
    cancelText: '取消',
    danger: true,
  })

  if (isConfirmed) {
    isDeleting.value = true
    try {
      await $fetch('/api/auth/delete', {
        method: 'DELETE',
      })
      currentUser.value = null
      showToast('您的账户及数据已成功注销', 'success')
      navigateTo('/login')
    }
    catch (error: unknown) {
      const err = error as { data?: { statusMessage?: string } }
      showToast(err.data?.statusMessage || '注销失败，请重试', 'error')
    }
    finally {
      isDeleting.value = false
    }
  }
}
</script>

<template>
  <div class="container">
    <div class="app-bg-glow" />

    <!-- Back to Dashboard -->
    <div style="margin-bottom: 1.5rem;">
      <NuxtLink
        to="/"
        class="btn btn-secondary"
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
          style="margin-right: 0.25rem;"
        ><line
          x1="19"
          y1="12"
          x2="5"
          y2="12"
        /><polyline points="12 19 5 12 12 5" /></svg>
        <span>返回控制面板</span>
      </NuxtLink>
    </div>

    <div
      v-if="currentUser"
      class="glass-panel profile-container"
    >
      <div class="profile-header">
        <div class="profile-avatar">
          {{ currentUser.username.substring(0, 2).toUpperCase() }}
        </div>
        <div class="profile-info">
          <h2>{{ currentUser.username }}</h2>
          <p>注册时间: {{ new Date(currentUser.createdAt).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' }) }}</p>
        </div>
      </div>

      <div style="margin-bottom: 2rem;">
        <h3
          style="margin-bottom: 1rem; font-family: var(--font-display); font-weight: 700;"
        >
          修改密码
        </h3>
        <form @submit.prevent="handleUpdatePassword">
          <div class="form-group">
            <label
              class="form-label"
              for="oldPassword"
            >旧密码</label>
            <input
              id="oldPassword"
              v-model="oldPassword"
              type="password"
              class="form-input"
              placeholder="请输入当前密码"
              required
            >
          </div>

          <div class="form-group">
            <label
              class="form-label"
              for="newPassword"
            >新密码</label>
            <input
              id="newPassword"
              v-model="newPassword"
              type="password"
              class="form-input"
              placeholder="新密码（不低于6位）"
              required
            >
          </div>

          <div class="form-group">
            <label
              class="form-label"
              for="confirmPassword"
            >确认新密码</label>
            <input
              id="confirmPassword"
              v-model="confirmPassword"
              type="password"
              class="form-input"
              placeholder="请再次输入新密码"
              required
            >
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            style="margin-top: 0.5rem;"
            :disabled="isUpdating"
          >
            {{ isUpdating ? '修改中...' : '确认修改' }}
          </button>
        </form>
      </div>

      <!-- Danger Zone -->
      <div class="danger-zone">
        <h3 class="danger-zone-title">
          危险区域
        </h3>
        <p
          style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 1rem;"
        >
          注销账号将永久删除您的个人信息以及所有关联的到期提醒记录。此操作不可撤销，请谨慎操作。
        </p>
        <button
          type="button"
          class="btn btn-danger"
          :disabled="isDeleting"
          @click="handleDeleteAccount"
        >
          {{ isDeleting ? '正在注销...' : '注销账号' }}
        </button>
      </div>
    </div>
  </div>
</template>
