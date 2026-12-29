<script setup lang="ts">
defineProps({
  theme: {
    type: String,
    default: 'dark',
  },
})

const emit = defineEmits(['toggle-theme'])
</script>

<template>
  <header>
    <!-- Logo -->
    <div class="logo">ferdy<span>.</span></div>

    <div class="header-actions">
      <!-- Development status -->
      <div class="status">
        <span class="dot"></span>
        Work in progress
      </div>

      <!-- Theme switcher -->
      <button
        type="button"
        class="theme-toggle"
        @click="emit('toggle-theme')"
        :aria-label="`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`"
        title="Switch theme"
      >
        <font-awesome-icon :icon="theme === 'dark' ? 'sun' : 'moon'" />
      </button>
    </div>
  </header>
</template>
