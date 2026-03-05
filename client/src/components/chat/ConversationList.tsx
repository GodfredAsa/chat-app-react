import { Link } from "react-router-dom"
import { SquarePlus } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { Conversation, User } from "@/types"
import { useAuthStore } from "@/stores/auth"

function getOtherParticipant(conv: Conversation, currentUserId: number): User | undefined {
  return conv.participants.find((p) => p.id !== currentUserId)
}

function formatTime(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 24 * 60 * 60 * 1000) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  if (diff < 2 * 24 * 60 * 60 * 1000) return "Yesterday"
  return d.toLocaleDateString([], { day: "numeric", month: "short" })
}

interface ConversationListProps {
  conversations: Conversation[]
  searchQuery: string
  onSearchChange: (v: string) => void
  onAddChat: () => void
  selectedId?: number
}

export function ConversationList({
  conversations,
  searchQuery,
  onSearchChange,
  onAddChat,
  selectedId,
}: ConversationListProps) {
  const user = useAuthStore((s) => s.user)
  if (!user) return null

  const filtered = searchQuery.trim()
    ? conversations.filter((c) => {
        const other = getOtherParticipant(c, user.id)
        return other?.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
          other?.email.toLowerCase().includes(searchQuery.toLowerCase())
      })
    : conversations

  return (
    <div className="flex h-full flex-col bg-background">
      <header className="flex shrink-0 items-center gap-2 border-b px-4 py-3">
        <h1 className="text-xl font-bold shrink-0">Chatting</h1>
        <Input
          placeholder="Search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="h-9 max-w-[180px] shrink"
        />
        <Button variant="ghost" size="icon" onClick={onAddChat} aria-label="New chat">
          <SquarePlus className="h-5 w-5" />
        </Button>
      </header>
      <div className="flex-1 min-h-0">
        <ScrollArea className="h-full pb-2">
          <ul className="space-y-0">
            {filtered.map((conv) => {
              const other = getOtherParticipant(conv, user.id)
              const name = other ? other.username : "Unknown"
              const initials = name.slice(0, 2).toUpperCase()
              const isSelected = conv.id === selectedId
              return (
                <li key={conv.id}>
                  <Link
                    to={`/conversations/${conv.id}`}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50",
                      isSelected && "bg-muted/80"
                    )}
                  >
                    <Avatar className="h-12 w-12 shrink-0">
                      <AvatarImage src={undefined} alt={name} />
                      <AvatarFallback className="bg-primary/20 text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">
                        {name}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {(conv.unread_count ?? 0) > 0
                          ? `${conv.unread_count} unread`
                          : "Tap to open"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {(conv.unread_count ?? 0) > 0 && (
                        <span
                          className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 text-xs font-medium text-primary-foreground"
                          aria-label={`${conv.unread_count} unread`}
                        >
                          {conv.unread_count! > 99 ? "99+" : conv.unread_count}
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {formatTime(conv.created_at)}
                      </span>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </ScrollArea>
      </div>
      <nav className="flex shrink-0 items-center justify-around border-t py-2">
        <Link
          to="/conversations"
          className="flex flex-col items-center gap-0.5 text-primary"
          aria-current="page"
        >
          <MessageIcon className="h-6 w-6" />
          <span className="text-xs font-medium">Message</span>
        </Link>
        <NavItem icon={<FeedIcon />} label="Feed" />
        <NavItem icon={<VideoIcon />} label="Video" />
        <NavItem icon={<CallIcon />} label="Call" />
        <Link to="/account" className="flex flex-col items-center gap-0.5 text-muted-foreground">
          <UserIcon className="h-6 w-6" />
          <span className="text-xs">Account</span>
        </Link>
      </nav>
    </div>
  )
}

function NavItem({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <button type="button" className="flex flex-col items-center gap-0.5 text-muted-foreground">
      {icon}
      <span className="text-xs">{label}</span>
    </button>
  )
}

function MessageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12z" />
    </svg>
  )
}
function FeedIcon() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m0 0V4a2 2 0 012-2h6a2 2 0 012 2v10" />
    </svg>
  )
}
function VideoIcon() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  )
}
function CallIcon() {
  return (
    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  )
}
function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  )
}
