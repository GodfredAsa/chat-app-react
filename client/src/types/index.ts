export interface User {
  id: number
  username: string
  email: string
  created_at: string
}

export interface Conversation {
  id: number
  created_at: string
  participants: User[]
  unread_count?: number
}

export interface Message {
  id: number
  conversation_id: number
  sender_id: number
  content: string
  created_at: string
  sender?: User
  image_url?: string | null
  audio_url?: string | null
}
