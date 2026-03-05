import { useState, useCallback, useEffect, useRef } from "react"
import { useParams } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { useConversations } from "@/hooks/useConversations"
import { useMessages } from "@/hooks/useMessages"
import { useWebSocket, type CallSignal } from "@/hooks/useWebSocket"
import { useAuthStore } from "@/stores/auth"
import { markConversationRead } from "@/lib/api"
import { ChatHeader } from "@/components/chat/ChatHeader"
import { MessageList } from "@/components/chat/MessageList"
import { MessageInput } from "@/components/chat/MessageInput"
import { AttachmentSheet } from "@/components/chat/AttachmentSheet"
import { IncomingCallModal } from "@/components/chat/IncomingCallModal"
import { ActiveCallBar } from "@/components/chat/ActiveCallBar"
import type { Message, User } from "@/types"

function getOtherParticipant(participants: User[], currentUserId: number): User | undefined {
  return participants.find((p) => p.id !== currentUserId)
}

export function Chat() {
  const { id } = useParams<{ id: string }>()
  const conversationId = id ? parseInt(id, 10) : null
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const queryClient = useQueryClient()
  const { data: conversations = [] } = useConversations()
  const conversation = conversations.find((c) => c.id === conversationId)
  const otherParticipant = conversation
    ? getOtherParticipant(conversation.participants, user?.id ?? 0)
    : null

  const { data: initialMessages = [], isLoading } = useMessages(conversationId)
  const [messages, setMessages] = useState<Message[]>([])

  useEffect(() => {
    if (conversationId != null) {
      markConversationRead(conversationId).then(() => {
        queryClient.invalidateQueries({ queryKey: ["conversations"] })
      })
    }
  }, [conversationId, queryClient])

  const [incomingCall, setIncomingCall] = useState<{
    fromUserId: number
    sdp: string
    sdpType: string
  } | null>(null)
  const [callActive, setCallActive] = useState(false)
  const [callOutgoing, setCallOutgoing] = useState(false)
  const [callBusy, setCallBusy] = useState(false)
  const peerRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const sendCallSignalRef = useRef<((s: { call: "offer" | "answer" | "ice" | "hangup"; sdp?: string; sdp_type?: string; candidate?: RTCIceCandidateInit }) => void) | null>(null)

  useEffect(() => {
    setMessages(initialMessages)
  }, [conversationId, initialMessages])

  const mergeMessage = useCallback((msg: Message) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev
      return [...prev, msg]
    })
  }, [])

  const closePeer = useCallback(() => {
    peerRef.current?.close()
    peerRef.current = null
    localStreamRef.current?.getTracks().forEach((t) => t.stop())
    localStreamRef.current = null
  }, [])

  const handleCallSignal = useCallback(
    (signal: CallSignal) => {
      const sendCallSignal = sendCallSignalRef.current
      if (!sendCallSignal) return
      if (signal.call === "offer" && signal.sdp && signal.sdp_type) {
        setIncomingCall({
          fromUserId: signal.from_user_id,
          sdp: signal.sdp,
          sdpType: signal.sdp_type,
        })
      } else if (signal.call === "answer" && signal.sdp && signal.sdp_type && peerRef.current) {
        peerRef.current.setRemoteDescription({ type: signal.sdp_type as RTCSdpType, sdp: signal.sdp }).catch(() => {})
      } else if (signal.call === "ice" && signal.candidate && peerRef.current) {
        peerRef.current.addIceCandidate(signal.candidate).catch(() => {})
      } else if (signal.call === "hangup") {
        closePeer()
        setIncomingCall(null)
        setCallActive(false)
        setCallOutgoing(false)
      }
    },
    [closePeer]
  )

  const { send, sendCallSignal } = useWebSocket(conversationId, token, mergeMessage, handleCallSignal)
  sendCallSignalRef.current = sendCallSignal

  useEffect(() => {
    return () => {
      if (peerRef.current) {
        sendCallSignalRef.current?.({ call: "hangup" })
        closePeer()
      }
    }
  }, [conversationId, closePeer])

  const handleSend = useCallback(
    (content: string, imageUrl?: string | null, audioUrl?: string | null) => {
      send(content.trim() || " ", imageUrl, audioUrl)
      setMessages((prev) => [
        ...prev,
        {
          id: -Date.now(),
          conversation_id: conversationId!,
          sender_id: user!.id,
          content: content.trim() || " ",
          created_at: new Date().toISOString(),
          sender: user ?? undefined,
          image_url: imageUrl ?? undefined,
          audio_url: audioUrl ?? undefined,
        },
      ])
    },
    [send, conversationId, user]
  )

  const [attachmentOpen, setAttachmentOpen] = useState(false)

  const startCall = useCallback(async () => {
    if (!otherParticipant || !sendCallSignalRef.current) return
    setCallBusy(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      localStreamRef.current = stream
      const pc = new RTCPeerConnection()
      peerRef.current = pc
      stream.getTracks().forEach((t) => pc.addTrack(t, stream))
      pc.onicecandidate = (e) => {
        if (e.candidate) sendCallSignalRef.current?.({ call: "ice", candidate: e.candidate.toJSON() })
      }
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      sendCallSignalRef.current?.({ call: "offer", sdp: offer.sdp!, sdp_type: offer.type })
      setCallOutgoing(true)
    } catch {
      closePeer()
    } finally {
      setCallBusy(false)
    }
  }, [otherParticipant, closePeer])

  const acceptCall = useCallback(async () => {
    if (!incomingCall || !sendCallSignalRef.current) return
    setCallBusy(true)
    try {
      const pc = new RTCPeerConnection()
      peerRef.current = pc
      await pc.setRemoteDescription({ type: incomingCall.sdpType as RTCSdpType, sdp: incomingCall.sdp })
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      localStreamRef.current = stream
      stream.getTracks().forEach((t) => pc.addTrack(t, stream))
      pc.onicecandidate = (e) => {
        if (e.candidate) sendCallSignalRef.current?.({ call: "ice", candidate: e.candidate.toJSON() })
      }
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      sendCallSignalRef.current?.({ call: "answer", sdp: answer.sdp!, sdp_type: answer.type })
      setIncomingCall(null)
      setCallActive(true)
    } catch {
      closePeer()
      setIncomingCall(null)
    } finally {
      setCallBusy(false)
    }
  }, [incomingCall])

  const declineCall = useCallback(() => {
    setIncomingCall(null)
  }, [])

  const hangUp = useCallback(() => {
    sendCallSignalRef.current?.({ call: "hangup" })
    closePeer()
    setCallActive(false)
    setCallOutgoing(false)
  }, [closePeer])

  if (!conversationId || !conversation) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        Loading...
      </div>
    )
  }

  if (!otherParticipant) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        Invalid conversation
      </div>
    )
  }

  const showCallBar = callActive || callOutgoing

  return (
    <>
      <div className="flex h-full flex-col bg-background/80">
        {showCallBar && (
          <ActiveCallBar otherParticipant={otherParticipant} onHangUp={hangUp} disabled={callBusy} />
        )}
        <ChatHeader
          otherParticipant={otherParticipant}
          onCallClick={startCall}
          callDisabled={callBusy || showCallBar}
        />
        <MessageList messages={messages} isLoading={isLoading} />
        <MessageInput
          onSend={handleSend}
          onAttachmentClick={() => setAttachmentOpen(true)}
        />
      </div>
      <AttachmentSheet
        open={attachmentOpen}
        onOpenChange={setAttachmentOpen}
        onImageSent={handleSend}
        onAudioSent={handleSend}
      />
      <IncomingCallModal
        open={!!incomingCall}
        caller={incomingCall ? otherParticipant ?? undefined : undefined}
        onAccept={acceptCall}
        onDecline={declineCall}
        disabled={callBusy}
      />
    </>
  )
}
