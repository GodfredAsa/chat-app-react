import { Link } from "react-router-dom"
import { ArrowLeft, Phone, Video, MoreVertical } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { User } from "@/types"

interface ChatHeaderProps {
  otherParticipant: User
  onCallClick?: () => void
  callDisabled?: boolean
}

export function ChatHeader({ otherParticipant, onCallClick, callDisabled }: ChatHeaderProps) {
  const name = otherParticipant.username
  const initials = name.slice(0, 2).toUpperCase()

  return (
    <header className="flex shrink-0 items-center gap-3 border-b bg-background px-3 py-2">
      <Button variant="ghost" size="icon" asChild className="shrink-0">
        <Link to="/conversations" aria-label="Back to conversations">
          <ArrowLeft className="h-5 w-5" />
        </Link>
      </Button>
      <Avatar className="h-10 w-10 shrink-0">
        <AvatarImage src={undefined} alt={name} />
        <AvatarFallback className="bg-primary/20 text-primary">{initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{name}</p>
        <p className="text-xs text-primary">Online</p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0"
        aria-label="Call"
        onClick={onCallClick}
        disabled={callDisabled}
      >
        <Phone className="h-5 w-5" />
      </Button>
      <Button variant="ghost" size="icon" className="shrink-0" aria-label="Video call">
        <Video className="h-5 w-5" />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="shrink-0" aria-label="Menu">
            <MoreVertical className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem>View profile</DropdownMenuItem>
          <DropdownMenuItem>Mute</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
