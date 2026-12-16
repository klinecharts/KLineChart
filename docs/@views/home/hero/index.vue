<script setup>
import { useData } from 'vitepress'
import { useClipboard } from '@vueuse/core'
import { computed } from 'vue'

import i18n from '../../../@i18n'
import HeroBackground from '../HeroBackground.vue'
import TextLogo from './TextLogo.vue'
import QuickStartButton from './QuickStartButton.vue'
import GithubStarButton from './GithubStarButton.vue'

const { lang } = useData()
const title = computed(() => i18n('view_home_hero_title', lang.value))
const titleParts = computed(() => lang.value === 'zh-CN' ? Array.from(title.value) : title.value.split(' '))
const installCommand = 'npm install klinecharts'
const { copy, copied } = useClipboard({ legacy: true })
</script>

<template>
  <div class="hero">
    <HeroBackground />
    <div class="container">
      <TextLogo />
      <h1 :key="lang" :aria-label="title">
        <template v-for="(part, index) in titleParts" :key="index">
          {{ index && lang !== 'zh-CN' ? ' ' : '' }}<span
            aria-hidden="true"
            :style="{ '--step': index / titleParts.length }"
          >{{ part }}</span>
        </template>
      </h1>
      <p class="tagline">
        {{ i18n('view_home_hero_desc', lang) }}
      </p>
      <div class="actions">
        <QuickStartButton />
        <GithubStarButton
          username="klinecharts"
          repo="KLineChart"
          :in-view="true"
        />
      </div>
      <div class="install">
        <span aria-hidden="true">$</span>
        <code>{{ installCommand }}</code>
        <button
          type="button"
          :aria-label="i18n(copied ? 'view_home_hero_copied' : 'view_home_hero_copy', lang)"
          :class="{ copied }"
          @click="copy(installCommand)"
        >
          <span class="copy-icon" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.hero {
  --nav-offset: calc(var(--vp-nav-height) + var(--vp-layout-top-height, 0px));
  position: relative;
  isolation: isolate;
  overflow: hidden;
  margin-top: calc(-1 * var(--nav-offset));
  padding: calc(var(--nav-offset) + clamp(76px, 9vw, 144px)) 20px var(--home-section-gap);
}

.container {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin: 0 auto;
  max-width: 1080px;
}

h1 {
  margin: clamp(20px, 2vw, 28px) 0 0;
  color: var(--vp-c-text-1);
  font-size: clamp(26px, 8.45vw, 64px);
  line-height: 1.18;
  font-weight: 700;
  letter-spacing: -.035em;
  text-wrap: balance;
}

h1:lang(en) {
  font-size: clamp(38px, 6.6vw, 68px);
  letter-spacing: -.055em;
}

.tagline {
  margin: 20px 0 0;
  max-width: 32em;
  line-height: 1.7;
  font-size: clamp(16px, 1.5vw, 19px);
  text-wrap: balance;
  color: color-mix(in srgb, var(--vp-c-text-2) 80%, var(--vp-c-text-1));
}

@media (max-width: 500px) {
  .tagline:lang(zh) {
    white-space: pre-line;
  }
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: clamp(10px, 1.1vw, 16px);
  margin-top: clamp(28px, 3vw, 40px);
  font-weight: 600;
}

.install {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  color: var(--vp-c-text-2);
  font: clamp(13px, 3.6vw, 14px)/1.5 var(--vp-font-family-mono);
}

.install > span {
  opacity: .75;
  user-select: none;
}

.install button {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  margin-inline: -4px -8px;
  border-radius: 7px;
  color: inherit;
  transition: color .2s, background-color .2s;
}

.install button:hover {
  color: var(--vp-c-text-1);
  background: color-mix(in srgb, currentColor 6%, transparent);
}

.copy-icon {
  position: relative;
  width: 14px;
  height: 14px;
}

.copy-icon::before,
.copy-icon::after {
  content: '';
  position: absolute;
  width: 10px;
  height: 10px;
  border: 1.4px solid currentColor;
  border-radius: 2.5px;
}

.copy-icon::before {
  top: 0;
  left: 0;
  clip-path: polygon(0 0, 100% 0, 100% 25%, 25% 25%, 25% 100%, 0 100%);
}

.copy-icon::after {
  right: 0;
  bottom: 0;
}

.copied .copy-icon::before {
  display: none;
}

.copied .copy-icon::after {
  width: 13px;
  height: 7px;
  bottom: 5px;
  border-width: 0 0 2px 2px;
  border-radius: 0;
  transform: rotate(-45deg);
  color: var(--vp-c-brand-1);
}

.container :focus-visible {
  outline: 2px solid var(--vp-c-text-1);
  outline-offset: 4px;
}

@media (prefers-reduced-motion: no-preference) {
  h1 span {
    display: inline-block;
    animation: settle .62s var(--home-ease-out) calc(.18s + .5s * var(--step)) backwards;
  }

  .tagline,
  .actions,
  .install {
    animation: reveal .6s var(--home-ease-out) .58s backwards;
  }

  .actions {
    animation-delay: .74s;
  }

  .install {
    animation-delay: .88s;
  }

  .actions:focus-within,
  .install:focus-within {
    animation: none;
  }
}

@keyframes settle {
  from {
    opacity: 0;
    transform: translateY(-.34em);
    filter: blur(4px);
  }
}

@keyframes reveal {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}
</style>
