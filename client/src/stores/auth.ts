import { create } from "zustand"
import type { User } from "@/types"

interface AuthState {
  token: string | null
  user: User | null
  setAuth: (token: string, user: User) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  token: typeof localStorage !== "undefined" ? localStorage.getItem("chat_token") : null,
  user: null,
  setAuth: (token, user) => {
    localStorage.setItem("chat_token", token)
    set({ token, user })
  },
  logout: () => {
    localStorage.removeItem("chat_token")
    set({ token: null, user: null })
  },
}))
