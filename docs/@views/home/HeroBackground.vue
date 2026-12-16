<script setup>
import { nextTick, ref, watch } from 'vue'
import { useData } from 'vitepress'
import {
  useElementVisibility, useLocalStorage, usePreferredReducedMotion, useRafFn, useResizeObserver
} from '@vueuse/core'

import { THEME_COLOR_STORAGE_KEY } from '../../.vitepress/theme/theme-color'

const canvas = ref(null)
const { isDark } = useData()
const themeColor = useLocalStorage(THEME_COLOR_STORAGE_KEY)
const motion = usePreferredReducedMotion()
const visible = useElementVisibility(canvas)
let phase = 0

// Closing levels in the artwork's 1440 × 640 coordinate system, from each edge inward.
const left = [
  354, 338, 357, 326, 298, 310, 285, 240, 261, 249, 289, 314,
  297, 320, 332, 361, 342, 320, 337, 384, 414, 396, 429, 418, 447
]
const right = [
  207, 246, 225, 262, 301, 280, 298, 266, 251, 292, 329, 314,
  352, 367, 344, 372, 405, 396, 416, 389, 417, 448, 434, 457, 477
]

function drawCandles (ctx, levels, mirrored) {
  const wicks = [12, 21, 8, 14, 26, 10, 17]
  ctx.lineWidth = 1.25
  for (let i = 1; i < levels.length; i++) {
    const x = i * 19 - 10
    const top = Math.min(levels[i - 1], levels[i])
    const bottom = Math.max(levels[i - 1], levels[i])
    const high = top - wicks[i % wicks.length]
    const low = bottom + wicks[(i + 3) % wicks.length]
    ctx.beginPath()
    ctx.moveTo(x, high)
    ctx.lineTo(x, top)
    ctx.moveTo(x, bottom)
    ctx.lineTo(x, low)
    ctx.stroke()

    const rising = mirrored ? levels[i] > levels[i - 1] : levels[i] < levels[i - 1]
    if (rising) {
      ctx.fillRect(x - 5, top, 10, bottom - top)
    } else {
      ctx.strokeRect(x - 5, top, 10, bottom - top)
    }
  }
}

function drawMarket (ctx, mirrored) {
  ctx.globalAlpha = .38
  drawCandles(ctx, mirrored ? right : left, mirrored)

  // Interpolate the control points so the lines fold across one another.
  const offset = mirrored ? 2.1 : 0
  const crest = 30 * Math.sin(phase + offset)
  const trough = 24 * Math.sin(phase + offset - 1.8)
  for (let line = 0; line < 42; line++) {
    const t = line / 41
    const drift = crest * (1 - t) + trough * t
    ctx.lineWidth = line === 0 ? 1.6 : .85
    ctx.globalAlpha = line === 0 ? .84 : .38 - t * .28
    ctx.beginPath()
    if (!mirrored) {
      ctx.moveTo(-5, 412 + 126 * t)
      ctx.bezierCurveTo(166 + trough, 210 + 182 * t + drift, 207, 536 - 174 * t + trough, 370, 495 - 12 * t + trough)
      ctx.bezierCurveTo(480, 468 + 80 * t + trough, 530, 523, 730, 545)
    } else {
      ctx.moveTo(-5, 273 + 242 * t)
      ctx.bezierCurveTo(104, 433 - 180 * t + drift, 170 + crest, 274 + 162 * t + trough, 318, 428 + 60 * t + drift)
      ctx.bezierCurveTo(453, 568 - 132 * t + drift, 535, 475, 730, 545)
    }
    ctx.stroke()
  }
}

function drawFrame () {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, 1440, 640)
  drawMarket(ctx, false)
  ctx.save()
  ctx.translate(1440, 0)
  ctx.scale(-1, 1)
  drawMarket(ctx, true)
  ctx.restore()
}

function resize () {
  const el = canvas.value
  const ctx = el?.getContext('2d')
  if (!ctx) return

  const { clientWidth: width, clientHeight: height } = el
  const scale = Math.min(window.devicePixelRatio, 2)
  el.width = width * scale
  el.height = height * scale
  ctx.scale(el.width / 1440, el.height / 640)
  ctx.fillStyle = getComputedStyle(el).color
  ctx.strokeStyle = ctx.fillStyle
  drawFrame()
}

useResizeObserver(canvas, resize)
watch([isDark, themeColor], () => nextTick(resize))

const { resume, pause } = useRafFn(({ delta }) => {
  phase += Math.min(delta, 100) * 2 * Math.PI / 14000
  drawFrame()
}, { immediate: false, fpsLimit: 30 })

watch([visible, motion], ([inView, preference]) => {
  if (inView && preference === 'no-preference') {
    resume()
  } else {
    pause()
  }
})
</script>

<template>
  <div class="hero-bg" aria-hidden="true">
    <canvas ref="canvas" />
  </div>
</template>

<style scoped>
.hero-bg {
  --light: color-mix(in srgb, var(--vp-c-brand-1) 11%, transparent);
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  background:
    radial-gradient(ellipse 34% 45% at 5% 61%, var(--light), transparent),
    radial-gradient(ellipse 34% 45% at 95% 54%, var(--light), transparent),
    radial-gradient(ellipse 58% 67% at 50% -16%, var(--light), transparent),
    var(--vp-c-bg);
  mask-image: linear-gradient(black 75%, transparent);
}

.hero-bg::before {
  --grid: clamp(48px, 5.3vw, 84px);
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, currentColor 1px, transparent 1px),
    linear-gradient(to bottom, currentColor 1px, transparent 1px);
  background-size: var(--grid) var(--grid);
  background-position: center;
  mask-image: radial-gradient(ellipse 65% 53% at 50% 55%, transparent 28%, black 76%, transparent);
  opacity: .035;
}

canvas {
  position: absolute;
  width: 100%;
  height: 100%;
  color: color-mix(in srgb, var(--vp-c-brand-1) 80%, var(--vp-c-text-1));
  mask-image: linear-gradient(90deg, black 10%, transparent 33% 67%, black 90%);
}

@media (prefers-reduced-motion: no-preference) {
  canvas {
    animation: market-in 1.4s var(--home-ease-out) backwards;
  }
}

@keyframes market-in {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
}

@media (max-width: 959px) {
  canvas {
    top: 13%;
    height: 88%;
    opacity: .68;
  }
}

@media (max-width: 639px) {
  canvas {
    top: 43%;
    height: 62%;
    opacity: .6;
    mask-image: linear-gradient(90deg, black, transparent 24% 76%, black);
  }
}
</style>
