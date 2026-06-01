interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  danger?: boolean
}

const show = ref(false)
const title = ref('')
const message = ref('')
const confirmText = ref('确认')
const cancelText = ref('取消')
const isDanger = ref(false)
let resolveFn: ((value: boolean) => void) | null = null

export function useConfirm() {
  function confirm(options: ConfirmOptions): Promise<boolean> {
    title.value = options.title
    message.value = options.message
    confirmText.value = options.confirmText || '确认'
    cancelText.value = options.cancelText || '取消'
    isDanger.value = options.danger || false
    show.value = true

    return new Promise<boolean>((resolve) => {
      resolveFn = resolve
    })
  }

  function handleConfirm() {
    show.value = false
    if (resolveFn) resolveFn(true)
  }

  function handleCancel() {
    show.value = false
    if (resolveFn) resolveFn(false)
  }

  return {
    show,
    title,
    message,
    confirmText,
    cancelText,
    isDanger,
    confirm,
    handleConfirm,
    handleCancel,
  }
}
