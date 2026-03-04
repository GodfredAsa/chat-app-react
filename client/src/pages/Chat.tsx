import { useState, useCallback, useEffect } from "react"
import { useParams } from "react-router-dom"
import { useConversations } from "@/hooks/useConversations"
import { useMessages } from "@/hooks/useMessages"
import { useWebSocket } from "@/hooks/useWebSocket"
import { useAuthStore } from "@/stores/auth"
import { ChatHeader } from "@/components/chat/ChatHeader"
import { MessageList } from "@/components/chat/MessageList"
import { MessageInput } from "@/components/chat/MessageInput"
import { AttachmentSheet } from "@/components/chat/AttachmentSheet"
import type { Message, User } from "@/types"

function getOtherParticipant(participants: User[], currentUserId: number): User | undefined {
  return participants.find((p) => p.id !== currentUserId)
}

export function Chat() {
  const { id } = useParams<{ id: string }>()
  const conversationId = id ? parseInt(id, 10) : null
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const { data: conversations = [] } = useConversations()
  const conversation = conversations.find((c) => c.id === conversationId)
  const otherParticipant = conversation
    ? getOtherParticipant(conversation.participants, user?.id ?? 0)
    : null

  const { data: initialMessages = [], isLoading } = useMessages(conversationId)
  const [messages, setMessages] = useState<Message[]>([])

  useEffect(() => {
    setMessages(initialMessages)
  }, [conversationId, initialMessages])

  const mergeMessage = useCallback((msg: Message) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev
      return [...prev, msg]
    })
  }, [])

  useWebSocket(conversationId, token, mergeMessage)

  const { send } = useWebSocket(conversationId, token, mergeMessage)

  const handleSend = useCallback(
    (content: string, imageUrl?: string | null) => {
      send(content.trim() || " ", imageUrl)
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
        },
      ])
    },
    [send, conversationId, user]
  )

  const [attachmentOpen, setAttachmentOpen] = useState(false)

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

  return (
    <>
      <div className="flex h-full flex-col bg-background/80">
        <ChatHeader otherParticipant={otherParticipant} />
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
      />
    </>
  )
}
