<script setup>
import { useData } from 'vitepress'
import VPFlyout from 'vitepress/dist/client/theme-default/components/VPFlyout.vue'
import { useNavOverflow } from 'vitepress/dist/client/theme-default/composables/nav-overflow'
import { computed } from 'vue'

import AppearanceSetting from './AppearanceSetting.vue'
import { APPEARANCE_ICON } from './appearance-icon'

const { site } = useData()
const overflow = useNavOverflow()
const isCollapsed = computed(() => !!overflow && !overflow.state.appearance)
const icon = APPEARANCE_ICON
</script>

<template>
  <VPFlyout
    v-if="
      site.appearance &&
      site.appearance !== 'force-dark' &&
      site.appearance !== 'force-auto'
    "
    :button="icon"
    :hiddenArrow="true"
    class="NavBarAppearance"
    :class="{ collapsed: isCollapsed }"
    :ref="(el) => overflow?.setClusterEl('appearance', el?.$el ?? el)"
  >
    <AppearanceSetting/>
  </VPFlyout>
</template>

<style scoped>
.NavBarAppearance {
  position: relative;
  display: none;
}

.NavBarAppearance :deep(.button) {
  padding: 0 4px
}

.NavBarAppearance :deep(.button svg) {
  display: block;
  width: 18px;
  height: 18px;
}

.NavBarAppearance :deep(.VPMenu) {
  padding: 14px;
}

@media (min-width: 48rem) {
  .NavBarAppearance {
    display: flex;
    align-items: center;
  }
}
</style>
