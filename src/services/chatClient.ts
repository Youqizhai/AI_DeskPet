export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  role: ChatRole
  content: string
}

export interface ChatSettings {
  baseUrl: string
  model: string
  hasApiKey?: boolean
}

export function sendChat(message: string, history: ChatMessage[]): Promise<string> {
  return window.deskPet.sendChat(message, history)
}

export function getSettings(): Promise<ChatSettings> {
  return window.deskPet.getSettings()
}

export function saveSettings(settings: Partial<ChatSettings>): Promise<ChatSettings> {
  return window.deskPet.saveSettings(settings)
}
