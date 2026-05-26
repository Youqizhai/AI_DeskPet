import { contextBridge, ipcRenderer } from 'electron'

type ChatRole = 'system' | 'user' | 'assistant'

interface ChatMessage {
  role: ChatRole
  content: string
}

interface ChatSettings {
  baseUrl: string
  model: string
  hasApiKey?: boolean
}

contextBridge.exposeInMainWorld('deskPet', {
  sendChat: (message: string, history: ChatMessage[]) =>
    ipcRenderer.invoke('chat:send', { message, history }),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: Partial<ChatSettings>) =>
    ipcRenderer.invoke('settings:save', settings),
  moveWindowBy: (x: number, y: number) => ipcRenderer.invoke('window:move-by', { x, y }),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize')
})
