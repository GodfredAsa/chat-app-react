import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import type { Message } from "@/types"

export function useMessages(conversationId: number | null) {
  return useQuery({
    queryKey: ["messages", conversationId],
    queryFn: async (): Promise<Message[]> => {
      if (!conversationId) return []
      const { data } = await api.get<Message[]>(
        `/conversations/${conversationId}/messages`
      )
      return data
    },
    enabled: !!conversationId,
  })
}
