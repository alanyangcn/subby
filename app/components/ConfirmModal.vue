<script setup lang="ts">
const {
  show,
  title,
  message,
  confirmText,
  cancelText,
  isDanger,
  handleConfirm,
  handleCancel,
} = useConfirm()
</script>

<template>
  <Transition name="fade">
    <div
      v-if="show"
      class="modal-overlay"
      @click.self="handleCancel"
    >
      <div class="glass-panel modal-content confirm-modal-box">
        <div class="modal-header">
          <h3 class="modal-title">
            {{ title }}
          </h3>
          <button
            class="modal-close"
            type="button"
            @click="handleCancel"
          >
            &times;
          </button>
        </div>

        <div class="confirm-modal-body">
          <p class="confirm-message">
            {{ message }}
          </p>
        </div>

        <div class="confirm-modal-actions">
          <button
            class="btn btn-secondary"
            type="button"
            @click="handleCancel"
          >
            {{ cancelText }}
          </button>
          <button
            :class="['btn', isDanger ? 'btn-danger' : 'btn-primary']"
            type="button"
            @click="handleConfirm"
          >
            {{ confirmText }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.confirm-modal-box {
  max-width: 400px;
}

.confirm-modal-body {
  margin-bottom: 1.75rem;
}

.confirm-message {
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.6;
}

.confirm-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-active .confirm-modal-box,
.fade-leave-active .confirm-modal-box {
  transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-enter-from .confirm-modal-box,
.fade-leave-to .confirm-modal-box {
  opacity: 0;
  transform: scale(0.95) translateY(10px);
}
</style>
