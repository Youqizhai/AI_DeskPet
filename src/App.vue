<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import {
  MessageCircle,
  Minimize2,
  Send,
  Settings,
  Sparkles,
  X
} from 'lucide-vue-next'
import PetSprite from '@/components/PetSprite.vue'
import type { PetState } from '@/config/petStates'
import {
  getSettings,
  saveSettings,
  sendChat,
  type ChatMessage,
  type ChatSettings
} from '@/services/chatClient'

interface UiMessage extends ChatMessage {
  id: number
  error?: boolean
}

const petState = ref<PetState>('waving')
const panelOpen = ref(true)
const settingsOpen = ref(false)
const busy = ref(false)
const input = ref('')
const messages = ref<UiMessage[]>([
  {
    id: 1,
    role: 'assistant',
    content: '我在。你可以直接问我问题。',
  }
])
const settings = reactive<ChatSettings>({
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini',
  hasApiKey: false
})
const chatBodyRef = ref<HTMLElement | null>(null)

let messageId = 2
let stateTimer: number | undefined
let dragging = false
let lastScreenX = 0
let lastScreenY = 0

const canSend = computed(() => Boolean(input.value.trim()) && !busy.value)
const apiHint = computed(() =>
  settings.hasApiKey ? '模型接口已配置' : '缺少 OPENAI_API_KEY，请先配置 .env.local'
)

function setState(state: PetState): void {
  petState.value = state
}

function setTemporaryState(state: PetState, duration = 1800): void {
  window.clearTimeout(stateTimer)
  setState(state)
  stateTimer = window.setTimeout(() => {
    if (!busy.value) setState(panelOpen.value ? 'waiting' : 'idle')
  }, duration)
}

function toChatHistory(): ChatMessage[] {
  return messages.value
    .filter((message) => !message.error)
    .map((message) => ({
      role: message.role,
      content: message.content
    }))
    .slice(-12)
}

async function scrollToBottom(): Promise<void> {
  await nextTick()
  if (!chatBodyRef.value) return
  chatBodyRef.value.scrollTop = chatBodyRef.value.scrollHeight
}

async function loadSettings(): Promise<void> {
  const loaded = await getSettings()
  settings.baseUrl = loaded.baseUrl
  settings.model = loaded.model
  settings.hasApiKey = loaded.hasApiKey
}

async function handleSaveSettings(): Promise<void> {
  const saved = await saveSettings({
    baseUrl: settings.baseUrl,
    model: settings.model
  })
  settings.baseUrl = saved.baseUrl
  settings.model = saved.model
  setTemporaryState('jumping', 1400)
}

async function handleSend(): Promise<void> {
  const text = input.value.trim()
  if (!text || busy.value) return

  const history = toChatHistory()
  messages.value.push({ id: messageId++, role: 'user', content: text })
  input.value = ''
  busy.value = true
  setState('running')
  await scrollToBottom()

  try {
    const reply = await sendChat(text, history)
    messages.value.push({ id: messageId++, role: 'assistant', content: reply })
    busy.value = false
    setTemporaryState('review', 3200)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    messages.value.push({
      id: messageId++,
      role: 'assistant',
      content: detail,
      error: true
    })
    busy.value = false
    setTemporaryState('failed', 3600)
  }

  await scrollToBottom()
}

function handleInputFocus(): void {
  if (!busy.value) setState('waiting')
}

function togglePanel(): void {
  panelOpen.value = !panelOpen.value
  setTemporaryState(panelOpen.value ? 'waiting' : 'idle', 800)
}

function minimizeWindow(): void {
  window.deskPet.minimizeWindow()
}

function closeWindow(): void {
  window.deskPet.closeWindow()
}

function handlePointerDown(event: PointerEvent): void {
  if (event.button !== 0) return
  dragging = true
  lastScreenX = event.screenX
  lastScreenY = event.screenY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function handlePointerMove(event: PointerEvent): void {
  if (!dragging) return

  const deltaX = event.screenX - lastScreenX
  const deltaY = event.screenY - lastScreenY
  lastScreenX = event.screenX
  lastScreenY = event.screenY

  if (Math.abs(deltaX) + Math.abs(deltaY) < 1) return
  window.deskPet.moveWindowBy(deltaX, deltaY)

  if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 2) {
    setState(deltaX > 0 ? 'running-right' : 'running-left')
  }
}

function handlePointerUp(event: PointerEvent): void {
  if (!dragging) return
  dragging = false
  ;(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
  if (!busy.value) setTemporaryState(panelOpen.value ? 'waiting' : 'idle', 900)
}

onMounted(async () => {
  await loadSettings()
  await scrollToBottom()

  window.setTimeout(() => {
    if (!busy.value) setState(panelOpen.value ? 'waiting' : 'idle')
  }, 1800)
})
</script>

<template>
  <main class="app-shell">
    <section v-if="panelOpen" class="chat-panel" aria-label="chat panel">
      <header class="panel-header">
        <div class="identity">
          <span class="status-dot" :class="{ ready: settings.hasApiKey }" />
          <span>Q版黑衣小水獭</span>
        </div>

        <div class="window-actions">
          <button
            type="button"
            class="icon-button"
            title="设置"
            @click="settingsOpen = !settingsOpen"
          >
            <Settings :size="16" />
          </button>
          <button type="button" class="icon-button" title="最小化" @click="minimizeWindow">
            <Minimize2 :size="16" />
          </button>
          <button type="button" class="icon-button danger" title="关闭" @click="closeWindow">
            <X :size="16" />
          </button>
        </div>
      </header>

      <form v-if="settingsOpen" class="settings-form" @submit.prevent="handleSaveSettings">
        <label>
          <span>Base URL</span>
          <input v-model="settings.baseUrl" type="text" spellcheck="false" />
        </label>
        <label>
          <span>Model</span>
          <input v-model="settings.model" type="text" spellcheck="false" />
        </label>
        <p class="api-hint">{{ apiHint }}</p>
        <button type="submit" class="save-button">
          <Sparkles :size="15" />
          保存
        </button>
      </form>

      <div ref="chatBodyRef" class="chat-body">
        <article
          v-for="message in messages"
          :key="message.id"
          class="message"
          :class="[message.role, { error: message.error }]"
        >
          {{ message.content }}
        </article>

        <article v-if="busy" class="message assistant pending">思考中...</article>
      </div>

      <form class="composer" @submit.prevent="handleSend">
        <textarea
          v-model="input"
          rows="2"
          placeholder="问点什么"
          @focus="handleInputFocus"
          @keydown.ctrl.enter.prevent="handleSend"
        />
        <button type="submit" class="send-button" title="发送" :disabled="!canSend">
          <Send :size="18" />
        </button>
      </form>
    </section>

    <button v-else type="button" class="bubble-button" title="打开聊天" @click="togglePanel">
      <MessageCircle :size="20" />
    </button>

    <section
      class="pet-stage"
      aria-label="desk pet"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="handlePointerUp"
      @dblclick="togglePanel"
    >
      <PetSprite :state="petState" />
    </section>
  </main>
</template>
