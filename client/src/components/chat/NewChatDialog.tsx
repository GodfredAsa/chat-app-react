import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "@/lib/api"
import { useUsers } from "@/hooks/useUsers"
import { useQueryClient } from "@tanstack/react-query"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface NewChatDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NewChatDialog({ open, onOpenChange }: NewChatDialogProps) {
  const [search, setSearch] = useState("")
  const { data: users = [], isLoading } = useUsers(search || undefined)
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const handleSelect = async (userId: number) => {
    try {
      const { data } = await api.post<{ id: number }>("/conversations", {
        participant_ids: [userId],
      })
      queryClient.invalidateQueries({ queryKey: ["conversations"] })
      onOpenChange(false)
      setSearch("")
      navigate(`/conversations/${data.id}`)
    } catch {
      // error toast could go here
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>New chat</DialogTitle>
        </DialogHeader>
        <Input
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-2"
        />
        <ScrollArea className="flex-1 min-h-[200px]">
          <ul className="space-y-0">
            {isLoading ? (
              <li className="py-4 text-center text-sm text-muted-foreground">
                Loading...
              </li>
            ) : (
              users.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(u.id)}
                    className="flex w-full items-center gap-3 px-2 py-3 text-left hover:bg-muted rounded-lg"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={undefined} />
                      <AvatarFallback className="bg-primary/20 text-primary">
                        {u.username.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{u.username}</p>
                      <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                    </div>
                  </button>
                </li>
              ))
            )}
          </ul>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
