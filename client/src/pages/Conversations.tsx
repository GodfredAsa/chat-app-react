import { useParams } from "react-router-dom"
import { MessageCircle } from "lucide-react"

export function Conversations() {
  const { id } = useParams<{ id: string }>()

  if (id) return null

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="rounded-full bg-primary/10 p-6">
        <MessageCircle className="h-16 w-16 text-primary" />
      </div>
      <h2 className="text-xl font-semibold">Select a conversation</h2>
      <p className="max-w-sm text-sm text-muted-foreground">
        Choose a chat from the list or start a new conversation.
      </p>
    </div>
  )
}
