import { useState, useCallback } from "react"
import { Smile, Camera, Paperclip, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface MessageInputProps {
  onSend: (content: string) => void
  onAttachmentClick?: () => void
  disabled?: boolean
}

export function MessageInput({
  onSend,
  onAttachmentClick,
  disabled,
}: MessageInputProps) {
  const [value, setValue] = useState("")

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault()
      const trimmed = value.trim()
      if (!trimmed || disabled) return
      onSend(trimmed)
      setValue("")
    },
    [value, onSend, disabled]
  )

  return (
    <form
      onSubmit={handleSubmit}
      className="flex shrink-0 items-center gap-2 border-t bg-background px-3 py-3"
    >
      <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label="Emoji">
        <Smile className="h-5 w-5" />
      </Button>
      <Input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Type something"
        className="flex-1 rounded-full border-2"
        disabled={disabled}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label="Camera"
      >
        <Camera className="h-5 w-5" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label="Attachment"
        onClick={onAttachmentClick}
      >
        <Paperclip className="h-5 w-5" />
      </Button>
      <Button
        type="submit"
        size="icon"
        className={cn("shrink-0 rounded-full bg-primary text-primary-foreground hover:bg-primary/90")}
        aria-label="Send message"
        disabled={disabled || !value.trim()}
      >
        <Send className="h-5 w-5" />
      </Button>
    </form>
  )
}
