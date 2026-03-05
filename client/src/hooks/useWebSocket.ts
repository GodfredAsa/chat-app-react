import { useEffect, useRef, useCallback } from "react"
import { getWsUrl } from "@/lib/api"
import type { Message } from "@/types"

export interface CallSignal {
  type: "call"
  conversation_id?: number
  from_user_id: number
  call: "offer" | "answer" | "ice" | "hangup"
  sdp?: string
  sdp_type?: string
  candidate?: RTCIceCandidateInit
}

export interface OutgoingCallSignal {
  call: "offer" | "answer" | "ice" | "hangup"
  sdp?: string
  sdp_type?: string
  candidate?: RTCIceCandidateInit
}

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
    audio_url?: string | null
  }
}

export function useWebSocket(
  conversationId: number | null,
  token: string | null,
  onMessage: (message: Message) => void,
  onCallSignal?: (signal: CallSignal) => void
) {
  const wsRef = useRef<WebSocket | null>(null)
  const onMessageRef = useRef(onMessage)
  const onCallSignalRef = useRef(onCallSignal)
  const conversationIdRef = useRef(conversationId)
  onMessageRef.current = onMessage
  onCallSignalRef.current = onCallSignal
  conversationIdRef.current = conversationId

  useEffect(() => {
    if (!conversationId || !token) return
    const url = getWsUrl(`/ws/conversations/${conversationId}`, token)
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as WsMessagePayload | CallSignal
        if (payload.type === "call" && "from_user_id" in payload) {
          const signal = payload as CallSignal
          const convId = conversationIdRef.current
          if (signal.conversation_id == null || signal.conversation_id === convId) {
            onCallSignalRef.current?.(signal)
          }
          return
        }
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
            audio_url: m.audio_url ?? undefined,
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
    (content: string, imageUrl?: string | null, audioUrl?: string | null) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        const payload: { type: string; content: string; image_url?: string; audio_url?: string } = {
          type: "message",
          content: content.trim() || " ",
        }
        if (imageUrl?.trim()) payload.image_url = imageUrl.trim()
        if (audioUrl?.trim()) payload.audio_url = audioUrl.trim()
        wsRef.current.send(JSON.stringify(payload))
      }
    },
    []
  )

  const sendCallSignal = useCallback(
    (signal: OutgoingCallSignal) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: "call", ...signal }))
      }
    },
    []
  )

  return { send, sendCallSignal, wsRef }
}
