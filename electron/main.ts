import { app, BrowserWindow, ipcMain, screen } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

type ChatRole = 'system' | 'user' | 'assistant'

interface ChatMessage {
  role: ChatRole
  content: string
}

interface ChatSettings {
  baseUrl: string
  model: string
}

const DEFAULT_SETTINGS: ChatSettings = {
  baseUrl: 'https://api.openai.com/v1',
  model: 'gpt-4o-mini'
}

let mainWindow: BrowserWindow | null = null

function readEnvFile(filePath: string): void {
  if (!existsSync(filePath)) return

  const lines = readFileSync(filePath, 'utf-8').split(/\r?\n/)
  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue

    const separatorIndex = line.indexOf('=')
    if (separatorIndex === -1) continue

    const key = line.slice(0, separatorIndex).trim()
    let value = line.slice(separatorIndex + 1).trim()
    if (!key || process.env[key]) continue

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    process.env[key] = value
  }
}

function loadLocalEnv(): void {
  const projectRoot = resolve(__dirname, '..', '..')
  readEnvFile(join(projectRoot, '.env'))
  readEnvFile(join(projectRoot, '.env.local'))
}

function getSettingsPath(): string {
  return join(app.getPath('userData'), 'settings.json')
}

function readSettings(): ChatSettings {
  const envSettings: ChatSettings = {
    baseUrl: process.env.OPENAI_BASE_URL || DEFAULT_SETTINGS.baseUrl,
    model: process.env.OPENAI_MODEL || DEFAULT_SETTINGS.model
  }

  const settingsPath = getSettingsPath()
  if (!existsSync(settingsPath)) return envSettings

  try {
    const saved = JSON.parse(readFileSync(settingsPath, 'utf-8')) as Partial<ChatSettings>
    return {
      baseUrl: saved.baseUrl?.trim() || envSettings.baseUrl,
      model: saved.model?.trim() || envSettings.model
    }
  } catch {
    return envSettings
  }
}

function saveSettings(settings: Partial<ChatSettings>): ChatSettings {
  const nextSettings: ChatSettings = {
    baseUrl: settings.baseUrl?.trim() || DEFAULT_SETTINGS.baseUrl,
    model: settings.model?.trim() || DEFAULT_SETTINGS.model
  }
  const settingsPath = getSettingsPath()
  mkdirSync(dirname(settingsPath), { recursive: true })
  writeFileSync(settingsPath, JSON.stringify(nextSettings, null, 2), 'utf-8')
  return nextSettings
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '')
}

function normalizeHistory(history: unknown): ChatMessage[] {
  if (!Array.isArray(history)) return []

  return history
    .filter((item): item is ChatMessage => {
      if (!item || typeof item !== 'object') return false
      const maybeMessage = item as Partial<ChatMessage>
      return (
        typeof maybeMessage.content === 'string' &&
        ['system', 'user', 'assistant'].includes(String(maybeMessage.role))
      )
    })
    .slice(-12)
}

async function sendChat(message: string, history: unknown): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('缺少 OPENAI_API_KEY。请复制 .env.example 为 .env.local，并填入你的模型接口配置。')
  }

  const settings = readSettings()
  const endpoint = `${normalizeBaseUrl(settings.baseUrl)}/chat/completions`
  const messages: ChatMessage[] = [
    {
      role: 'system',
      content:
        '你是 Q版黑衣小水獭桌宠，一个简洁、可靠、偏学习和工程陪伴的中文 AI 助手。回答要直接、有逻辑，不要废话。'
    },
    ...normalizeHistory(history),
    {
      role: 'user',
      content: message
    }
  ]

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: settings.model,
      messages,
      temperature: 0.7
    })
  })

  if (!response.ok) {
    const detail = await response.text()
    throw new Error(`模型请求失败：${response.status} ${detail.slice(0, 300)}`)
  }

  const data = await response.json()
  const content = data?.choices?.[0]?.message?.content
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('模型没有返回有效文本。')
  }

  return content.trim()
}

function createWindow(): void {
  const { workArea } = screen.getPrimaryDisplay()
  const width = 560
  const height = 560

  mainWindow = new BrowserWindow({
    width,
    height,
    x: workArea.x + workArea.width - width - 24,
    y: workArea.y + workArea.height - height - 24,
    frame: false,
    transparent: true,
    resizable: false,
    hasShadow: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: join(__dirname, '../preload/preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  mainWindow.setAlwaysOnTop(true, 'floating')
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

loadLocalEnv()

ipcMain.handle('settings:get', () => ({
  ...readSettings(),
  hasApiKey: Boolean(process.env.OPENAI_API_KEY)
}))

ipcMain.handle('settings:save', (_event, settings: Partial<ChatSettings>) => saveSettings(settings))

ipcMain.handle('chat:send', async (_event, payload: { message: string; history: ChatMessage[] }) => {
  const message = payload?.message?.trim()
  if (!message) throw new Error('消息不能为空。')
  return sendChat(message, payload.history)
})

ipcMain.handle('window:move-by', (_event, delta: { x: number; y: number }) => {
  if (!mainWindow) return
  const [currentX, currentY] = mainWindow.getPosition()
  mainWindow.setPosition(currentX + Math.round(delta.x || 0), currentY + Math.round(delta.y || 0))
})

ipcMain.handle('window:close', () => mainWindow?.close())
ipcMain.handle('window:minimize', () => mainWindow?.minimize())

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
