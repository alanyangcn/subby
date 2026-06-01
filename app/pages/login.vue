<script setup lang="ts">
const { currentUser, fetchUser } = useAuth()
const { showToast } = useToast()

const activeTab = ref<'login' | 'register'>('login')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')

const isSubmitting = ref(false)
const showPassword = ref(false)

// Redirect if already logged in
onMounted(async () => {
  await fetchUser()
  if (currentUser.value) {
    navigateTo('/')
  }
})

function switchTab(tab: 'login' | 'register') {
  activeTab.value = tab
  username.value = ''
  password.value = ''
  confirmPassword.value = ''
}

interface User {
  id: number
  username: string
  createdAt: number
}

async function handleSubmit() {
  if (isSubmitting.value) return

  if (!username.value.trim() || !password.value) {
    showToast('请输入用户名和密码', 'error')
    return
  }

  if (activeTab.value === 'register') {
    if (password.value !== confirmPassword.value) {
      showToast('两次输入的密码不一致', 'error')
      return
    }
    if (password.value.length < 6) {
      showToast('密码长度至少为 6 位', 'error')
      return
    }
  }

  isSubmitting.value = true

  try {
    if (activeTab.value === 'login') {
      const res = await $fetch<{ user: User }>('/api/auth/login', {
        method: 'POST',
        body: {
          username: username.value.trim(),
          password: password.value,
        },
      })
      currentUser.value = res.user
      showToast('登录成功！欢迎回来', 'success')
      navigateTo('/')
    }
    else {
      const res = await $fetch<{ user: User }>('/api/auth/register', {
        method: 'POST',
        body: {
          username: username.value.trim(),
          password: password.value,
          confirmPassword: confirmPassword.value,
        },
      })
      currentUser.value = res.user
      showToast('注册成功并已自动登录！', 'success')
      navigateTo('/')
    }
  }
  catch (error: unknown) {
    console.error(error)
    const err = error as { data?: { statusMessage?: string } }
    showToast(err.data?.statusMessage || '操作失败，请重试', 'error')
  }
  finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <div class="auth-wrapper">
    <div class="app-bg-glow" />

    <div class="glass-panel auth-card">
      <div
        style="display: flex; justify-content: center; margin-bottom: 1.5rem;"
      >
        <div
          class="brand-icon"
          style="display: flex; align-items: center; justify-content: center; color: white;"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          ><path d="M5 2h14M5 22h14M19 2v4a7 7 0 0 1-7 7 7 7 0 0 1-7-7V2M5 22v-4a7 7 0 0 1 7-7 7 7 0 0 1 7 7v4" /></svg>
        </div>
      </div>

      <h1 class="auth-title">
        {{ activeTab === 'login' ? 'Subby 倒数日' : '创建新账户' }}
      </h1>
      <p class="auth-subtitle">
        {{ activeTab === 'login' ? '管理你的订阅与域名到期提醒' : '只需几秒，开启到期省心提醒' }}
      </p>

      <!-- Tabs -->
      <div class="tabs-header">
        <button
          class="tab-btn"
          :class="{ active: activeTab === 'login' }"
          type="button"
          @click="switchTab('login')"
        >
          登录
        </button>
        <button
          class="tab-btn"
          :class="{ active: activeTab === 'register' }"
          type="button"
          @click="switchTab('register')"
        >
          注册
        </button>
      </div>

      <!-- Form -->
      <form @submit.prevent="handleSubmit">
        <div class="form-group">
          <label
            class="form-label"
            for="username"
          >用户名</label>
          <div class="input-wrapper">
            <input
              id="username"
              v-model="username"
              type="text"
              class="form-input"
              placeholder="请输入用户名"
              required
              autocomplete="username"
            >
          </div>
        </div>

        <div class="form-group">
          <label
            class="form-label"
            for="password"
          >密码</label>
          <div class="input-wrapper">
            <input
              id="password"
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请输入密码"
              required
              autocomplete="current-password"
            >
            <button
              class="input-suffix-btn"
              type="button"
              style="display: flex; align-items: center; justify-content: center;"
              @click="showPassword = !showPassword"
            >
              <svg
                v-if="showPassword"
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle
                cx="12"
                cy="12"
                r="3"
              /></svg>
              <svg
                v-else
                xmlns="http://www.w3.org/2000/svg"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line
                x1="1"
                y1="1"
                x2="23"
                y2="23"
              /></svg>
            </button>
          </div>
        </div>

        <div
          v-if="activeTab === 'register'"
          class="form-group"
        >
          <label
            class="form-label"
            for="confirmPassword"
          >确认密码</label>
          <div class="input-wrapper">
            <input
              id="confirmPassword"
              v-model="confirmPassword"
              :type="showPassword ? 'text' : 'password'"
              class="form-input"
              placeholder="请再次输入密码"
              required
              autocomplete="new-password"
            >
          </div>
        </div>

        <button
          type="submit"
          class="btn btn-primary"
          style="width: 100%; margin-top: 1.5rem; height: 48px;"
          :disabled="isSubmitting"
        >
          <span v-if="isSubmitting">提交中...</span>
          <span v-else>{{ activeTab === 'login' ? '登 录' : '注 册' }}</span>
        </button>
      </form>
    </div>
  </div>
</template>
