<script setup>
import { useData } from 'vitepress'

import i18n from '../../../@i18n'

const { lang } = useData()

</script>

<template>
  <a class="quick-start-button" rel="noreferrer" :href="lang === 'zh-CN' ? '/guide/quick-start' : '/en-US/guide/quick-start'">
    {{ i18n('view_home_hero_button', lang) }}
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 10h13m-5.5-5.5L16 10l-5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  </a>
</template>

<style scoped>
.quick-start-button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 46px;
  padding: 0 24px;
  border-radius: 12px;
  background: linear-gradient(180deg, var(--vp-c-indigo-3), var(--vp-c-indigo-2));
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 35%),
    0 4px 18px color-mix(in srgb, var(--vp-c-brand-1) 14%, transparent);
  color: #141416;
  font-size: 15px;
  transition: box-shadow .2s;
}

.quick-start-button:hover {
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 55%),
    0 4px 24px color-mix(in srgb, var(--vp-c-brand-1) 28%, transparent);
}

@media (prefers-reduced-motion: no-preference) {
  .quick-start-button svg {
    transition: transform .2s;
  }

  .quick-start-button:hover svg {
    transform: translateX(3px);
  }
}

@media (max-width: 639px) {
  .quick-start-button {
    min-height: 42px;
    padding: 0 14px;
    gap: 6px;
    font-size: 14px;
  }
}

@media (max-width: 359px) {
  .quick-start-button svg {
    display: none;
  }
}
</style>
