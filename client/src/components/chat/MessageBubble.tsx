import { cn } from "@/lib/utils"
import { getImageUrl, getAudioUrl } from "@/lib/api"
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
        {message.image_url ? (
          <a
            href={getImageUrl(message.image_url)}
            target="_blank"
            rel="noopener noreferrer"
            className="block overflow-hidden rounded-lg"
          >
            <img
              src={getImageUrl(message.image_url)}
              alt=""
              className="max-h-64 max-w-full rounded-lg object-contain"
            />
          </a>
        ) : null}
        {message.audio_url ? (
          <div className={cn("mt-1", (message.image_url || message.content.trim()) && "mt-2")}>
            <audio
              controls
              src={getAudioUrl(message.audio_url)}
              className="h-10 max-w-full"
              preload="metadata"
            />
          </div>
        ) : null}
        {message.content.trim() !== "" && message.content.trim() !== " " ? (
          <p className={cn("whitespace-pre-wrap break-words text-sm", (message.image_url || message.audio_url) && "mt-2")}>
            {message.content}
          </p>
        ) : null}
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
