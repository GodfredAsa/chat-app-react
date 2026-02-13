import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api"
import type { User } from "@/types"

export function useUsers(search?: string) {
  return useQuery({
    queryKey: ["users", search ?? ""],
    queryFn: async (): Promise<User[]> => {
      const { data } = await api.get<User[]>("/users", {
        params: search ? { search } : {},
      })
      return data
    },
  })
}
