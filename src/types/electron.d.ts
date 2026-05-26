import type { ChatMessage, ChatSettings } from '@/services/chatClient'

declare global {
  interface Window {
    deskPet: {
      sendChat: (message: string, history: ChatMessage[]) => Promise<string>
      getSettings: () => Promise<ChatSettings>
      saveSettings: (settings: Partial<ChatSettings>) => Promise<ChatSettings>
      moveWindowBy: (x: number, y: number) => Promise<void>
      closeWindow: () => Promise<void>
      minimizeWindow: () => Promise<void>
    }
  }
}

export {}
