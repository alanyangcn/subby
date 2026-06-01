<script setup lang="ts">
const props = defineProps<{
  item?: {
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
}>()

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

const emit = defineEmits<{
  (e: 'submit', form: FormPayload): void
  (e: 'cancel'): void
}>()

const form = ref({
  id: props.item?.id,
  title: props.item?.title || '',
  expiryDate: props.item?.expiryDate || Date.now() + 30 * 24 * 60 * 60 * 1000, // default 30 days out
  category: props.item?.category || 'subscription',
  remindBeforeDays: props.item?.remindBeforeDays !== undefined ? props.item.remindBeforeDays : 3,
  price: props.item?.price !== undefined ? props.item.price : 0,
  currency: props.item?.currency || 'CNY',
  renewalCycle: props.item?.renewalCycle || 'monthly',
  autoRenew: props.item?.autoRenew !== undefined ? props.item.autoRenew === 1 : true,
  notes: props.item?.notes || '',
})

// Bind date picker input (YYYY-MM-DD)
const dateInputVal = computed({
  get() {
    const d = new Date(form.value.expiryDate)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  },
  set(val) {
    if (val) {
      // Set to the start of that day (local time)
      const d = new Date(val)
      d.setHours(0, 0, 0, 0)
      form.value.expiryDate = d.getTime()
    }
  },
})

function handleSubmit() {
  if (!form.value.title.trim()) return

  // Format data for api
  emit('submit', {
    ...form.value,
    autoRenew: form.value.autoRenew ? 1 : 0,
  })
}
</script>

<template>
  <form @submit.prevent="handleSubmit">
    <div class="form-group">
      <label
        class="form-label"
        for="item-title"
      >名称 / 标题</label>
      <input
        id="item-title"
        v-model="form.title"
        type="text"
        class="form-input"
        placeholder="如：Netflix 订阅、腾讯云续费"
        required
      >
    </div>

    <div class="form-grid">
      <div class="form-group">
        <label
          class="form-label"
          for="item-category"
        >分类</label>
        <select
          id="item-category"
          v-model="form.category"
          class="sort-select"
          style="width: 100%;"
        >
          <option value="subscription">
            订阅服务
          </option>
          <option value="domain">
            域名续费
          </option>
          <option value="hosting">
            云服务器
          </option>
          <option value="other">
            其它提醒
          </option>
        </select>
      </div>

      <div class="form-group">
        <label
          class="form-label"
          for="item-expiry"
        >到期日期</label>
        <input
          id="item-expiry"
          v-model="dateInputVal"
          type="date"
          class="form-input"
          required
        >
      </div>
    </div>

    <div class="form-grid">
      <div class="form-group">
        <label
          class="form-label"
          for="item-price"
        >费用 / 金额</label>
        <input
          id="item-price"
          v-model.number="form.price"
          type="number"
          step="0.01"
          min="0"
          class="form-input"
          required
        >
      </div>

      <div class="form-group">
        <label
          class="form-label"
          for="item-currency"
        >币种</label>
        <select
          id="item-currency"
          v-model="form.currency"
          class="sort-select"
          style="width: 100%;"
        >
          <option value="CNY">
            CNY (¥)
          </option>
          <option value="USD">
            USD ($)
          </option>
        </select>
      </div>
    </div>

    <div class="form-grid">
      <div class="form-group">
        <label
          class="form-label"
          for="item-cycle"
        >续费周期</label>
        <select
          id="item-cycle"
          v-model="form.renewalCycle"
          class="sort-select"
          style="width: 100%;"
        >
          <option value="monthly">
            按月
          </option>
          <option value="yearly">
            按年
          </option>
          <option value="once">
            一次性 (不自动续费)
          </option>
        </select>
      </div>

      <div class="form-group">
        <label
          class="form-label"
          for="item-remind"
        >提前提醒天数</label>
        <input
          id="item-remind"
          v-model.number="form.remindBeforeDays"
          type="number"
          min="0"
          max="365"
          class="form-input"
          required
        >
      </div>
    </div>

    <div
      v-if="form.renewalCycle !== 'once'"
      class="form-group"
      style="display: flex; align-items: center; gap: 0.5rem; margin: 0.5rem 0 1rem;"
    >
      <input
        id="item-autorenew"
        v-model="form.autoRenew"
        type="checkbox"
        style="width: 16px; height: 16px; cursor: pointer;"
      >
      <label
        class="form-label"
        for="item-autorenew"
        style="margin-bottom: 0; cursor: pointer;"
      >到期自动续费 (顺延至下一周期)</label>
    </div>

    <div class="form-group">
      <label
        class="form-label"
        for="item-notes"
      >备注 (选填)</label>
      <textarea
        id="item-notes"
        v-model="form.notes"
        class="form-input"
        placeholder="记录一下账号密码或续费注意事项..."
        rows="3"
        style="resize: none;"
      />
    </div>

    <div
      style="display: flex; justify-content: flex-end; gap: 0.75rem; border-top: 1px solid var(--border-color); padding-top: 1.25rem; margin-top: 1rem;"
    >
      <button
        class="btn btn-secondary"
        type="button"
        @click="emit('cancel')"
      >
        取消
      </button>
      <button
        class="btn btn-primary"
        type="submit"
      >
        保存
      </button>
    </div>
  </form>
</template>
