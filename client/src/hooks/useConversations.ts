import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import type { Conversation } from "@/types"

export function useConversations() {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: async (): Promise<Conversation[]> => {
      const { data } = await api.get<Conversation[]>("/conversations")
      return data
    },
  })
}
