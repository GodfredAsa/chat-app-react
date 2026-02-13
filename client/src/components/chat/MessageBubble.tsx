import { cn } from "@/lib/utils"
import type { Message } from "@/types"
import { useAuthStore } from "@/stores/auth"

interface MessageBubbleProps {
  message: Message
}

function formatMessageTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const user = useAuthStore((s) => s.user)
  const isSent = user?.id === message.sender_id

  return (
    <div
      className={cn(
        "flex w-full",
        isSent ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-4 py-2 shadow-sm",
          isSent
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "border bg-card text-card-foreground rounded-bl-md"
        )}
      >
        <p className="whitespace-pre-wrap break-words text-sm">{message.content}</p>
        <p
          className={cn(
            "mt-1 text-xs",
            isSent ? "text-primary-foreground/80" : "text-muted-foreground"
          )}
        >
          {formatMessageTime(message.created_at)}
        </p>
      </div>
    </div>
  )
}
