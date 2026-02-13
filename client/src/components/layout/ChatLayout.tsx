import { useState } from "react"
import { Outlet, useParams } from "react-router-dom"
import { useConversations } from "@/hooks/useConversations"
import { ConversationList } from "@/components/chat/ConversationList"
import { NewChatDialog } from "@/components/chat/NewChatDialog"

export function ChatLayout() {
  const [searchQuery, setSearchQuery] = useState("")
  const [addChatOpen, setAddChatOpen] = useState(false)
  const { data: conversations = [] } = useConversations()
  const { id } = useParams<{ id: string }>()
  const selectedId = id ? parseInt(id, 10) : undefined

  return (
    <>
      <div className="flex h-screen w-full overflow-hidden">
        {/* Conversation list: always visible on desktop; on small screens hidden when a conversation is open */}
        <aside
          className={`
            flex w-full flex-col border-r bg-background md:w-[380px] md:shrink-0
            ${id ? "hidden md:flex" : "flex"}
          `}
        >
          <ConversationList
            conversations={conversations}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onAddChat={() => setAddChatOpen(true)}
            selectedId={selectedId}
          />
        </aside>
        {/* Conversation detail or empty state */}
        <main className="flex min-w-0 flex-1 flex-col bg-muted/30">
          <Outlet />
        </main>
      </div>
      <NewChatDialog open={addChatOpen} onOpenChange={setAddChatOpen} />
    </>
  )
}
