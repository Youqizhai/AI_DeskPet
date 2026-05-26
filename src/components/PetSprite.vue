<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import spritesheetUrl from '@/assets/pets/q-hoodie-otter/spritesheet.webp'
import {
  ATLAS_COLUMNS,
  ATLAS_ROWS,
  CELL_HEIGHT,
  CELL_WIDTH,
  PET_STATES,
  type PetState
} from '@/config/petStates'

const props = defineProps<{
  state: PetState
}>()

const frame = ref(0)
let timer: number | undefined

const currentConfig = computed(() => PET_STATES[props.state])

const spriteStyle = computed(() => ({
  width: `${CELL_WIDTH}px`,
  height: `${CELL_HEIGHT}px`,
  backgroundImage: `url("${spritesheetUrl}")`,
  backgroundSize: `${CELL_WIDTH * ATLAS_COLUMNS}px ${CELL_HEIGHT * ATLAS_ROWS}px`,
  backgroundPosition: `-${frame.value * CELL_WIDTH}px -${currentConfig.value.row * CELL_HEIGHT}px`
}))

function scheduleNextFrame(): void {
  window.clearTimeout(timer)
  const config = currentConfig.value
  const duration = config.durations[frame.value] ?? 140

  timer = window.setTimeout(() => {
    frame.value = (frame.value + 1) % config.frames
    scheduleNextFrame()
  }, duration)
}

watch(
  () => props.state,
  () => {
    frame.value = 0
    scheduleNextFrame()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  window.clearTimeout(timer)
})
</script>

<template>
  <div class="pet-sprite" :style="spriteStyle" aria-label="Q版黑衣小水獭" />
</template>
