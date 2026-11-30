<template>
  <Teleport to="body">
    <div class="modal-overlay" @click.self="$emit('close')">
      <div class="modal" :style="{ maxWidth: width }">
        <div class="modal-header">
          <h3>{{ title }}</h3>
          <button class="modal-close" @click="$emit('close')" title="Cerrar">&times;</button>
        </div>
        <div class="modal-body">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
defineProps({
  title: String,
  width: { type: String, default: '480px' },
})
defineEmits(['close'])
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
  backdrop-filter: blur(2px);
}

.modal {
  background: #ffffff;
  border-radius: 12px;
  border: 1px solid #cbd5e1;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 22px 48px rgba(15, 23, 42, 0.22);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px 16px;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}

.modal-header h3 {
  font-size: 17px;
  color: #0f172a;
  font-weight: 700;
  letter-spacing: -0.01em;
  margin: 0;
}

.modal-close {
  background: transparent;
  border: 1px solid transparent;
  border-radius: 6px;
  font-size: 22px;
  color: #64748b;
  cursor: pointer;
  padding: 0 6px;
  line-height: 1.1;
  transition: background-color 0.18s, color 0.18s;
}

.modal-close:hover {
  background: #fef2f2;
  color: #991b1b;
}

.modal-body {
  padding: 20px 24px 24px;
}
</style>