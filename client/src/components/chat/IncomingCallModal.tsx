import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Phone, PhoneOff } from "lucide-react"
import type { User } from "@/types"

interface IncomingCallModalProps {
  open: boolean
  caller?: User | null
  onAccept: () => void
  onDecline: () => void
  disabled?: boolean
}

export function IncomingCallModal({
  open,
  caller,
  onAccept,
  onDecline,
  disabled,
}: IncomingCallModalProps) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onDecline()}>
      <DialogContent className="sm:max-w-xs" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Incoming call</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {caller ? `${caller.username} is calling you` : "Someone is calling you"}
        </p>
        <div className="flex justify-center gap-4 pt-4">
          <Button
            variant="destructive"
            size="icon"
            className="h-14 w-14 rounded-full"
            onClick={onDecline}
            disabled={disabled}
            aria-label="Decline"
          >
            <PhoneOff className="h-7 w-7" />
          </Button>
          <Button
            size="icon"
            className="h-14 w-14 rounded-full bg-green-600 hover:bg-green-700"
            onClick={onAccept}
            disabled={disabled}
            aria-label="Accept"
          >
            <Phone className="h-7 w-7" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
