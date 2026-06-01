interface User {
  id: number
  username: string
  createdAt: number
}

const currentUser = ref<User | null>(null)
const loadingUser = ref(true)

export function useAuth() {
  const { showToast } = useToast()

  async function fetchUser() {
    loadingUser.value = true
    try {
      const data = await $fetch<{ user: User | null }>('/api/auth/me')
      currentUser.value = data.user
    }
    catch {
      currentUser.value = null
    }
    finally {
      loadingUser.value = false
    }
  }

  async function logout() {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
      currentUser.value = null
      showToast('退出登录成功', 'success')
      navigateTo('/login')
    }
    catch (e: unknown) {
      const err = e as { statusMessage?: string }
      showToast(err.statusMessage || '登出失败', 'error')
    }
  }

  return {
    currentUser,
    loadingUser,
    fetchUser,
    logout,
  }
}
