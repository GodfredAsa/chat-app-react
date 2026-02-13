import axios from "axios"
import { useAuthStore } from "@/stores/auth"

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000"

export const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) useAuthStore.getState().logout()
    return Promise.reject(err)
  }
)

export function getWsUrl(path: string, token: string): string {
  const base = API_BASE.replace(/^https?/, (s) => (s === "https" ? "wss" : "ws"))
  const sep = path.startsWith("/") ? "" : "/"
  return `${base}${sep}${path}${path.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`
}
