import { Button } from "@/components/ui/button"
import { PhoneOff } from "lucide-react"
import type { User } from "@/types"

interface ActiveCallBarProps {
  otherParticipant: User
  onHangUp: () => void
  disabled?: boolean
}

export function ActiveCallBar({ otherParticipant, onHangUp, disabled }: ActiveCallBarProps) {
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b bg-primary/10 px-3 py-2">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-2 w-2 rounded-full bg-green-500 animate-pulse" aria-hidden />
        <span className="text-sm font-medium">In call with {otherParticipant.username}</span>
      </div>
      <Button
        variant="destructive"
        size="icon"
        className="h-10 w-10 rounded-full shrink-0"
        onClick={onHangUp}
        disabled={disabled}
        aria-label="Hang up"
      >
        <PhoneOff className="h-5 w-5" />
      </Button>
    </div>
  )
}
