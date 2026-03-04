import { useEffect, useRef, useCallback } from "react"
import { getWsUrl } from "@/lib/api"
import type { Message } from "@/types"

interface WsMessagePayload {
  type: string
  message?: {
    id: number
    conversation_id: number
    sender_id: number
    content: string
    created_at: string
    sender?: { id: number; username: string; email: string; created_at: string }
    image_url?: string | null
  }
}

export function useWebSocket(
  conversationId: number | null,
  token: string | null,
  onMessage: (message: Message) => void
) {
  const wsRef = useRef<WebSocket | null>(null)
  const onMessageRef = useRef(onMessage)
  onMessageRef.current = onMessage

  useEffect(() => {
    if (!conversationId || !token) return
    const url = getWsUrl(`/ws/conversations/${conversationId}`, token)
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onmessage = (event) => {
      try {
        const payload: WsMessagePayload = JSON.parse(event.data)
        if (payload.type === "message" && payload.message) {
          const m = payload.message
          onMessageRef.current({
            id: m.id,
            conversation_id: m.conversation_id,
            sender_id: m.sender_id,
            content: m.content,
            created_at: m.created_at,
            sender: m.sender,
            image_url: m.image_url ?? undefined,
          })
        }
      } catch {
        // ignore parse errors
      }
    }

    return () => {
      ws.close()
      wsRef.current = null
    }
  }, [conversationId, token])

  const send = useCallback(
    (content: string, imageUrl?: string | null) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        const payload: { type: string; content: string; image_url?: string } = {
          type: "message",
          content: content.trim() || " ",
        }
        if (imageUrl?.trim()) payload.image_url = imageUrl.trim()
        wsRef.current.send(JSON.stringify(payload))
      }
    },
    []
  )

  return { send }
}
