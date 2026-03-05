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
  if (config.data instanceof FormData) delete config.headers["Content-Type"]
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

export function getImageUrl(path: string | null | undefined): string {
  if (!path) return ""
  if (path.startsWith("http")) return path
  const base = API_BASE.replace(/\/$/, "")
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`
}

export async function uploadImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append("file", file)
  if (!useAuthStore.getState().token) throw new Error("Not authenticated")
  const { data } = await api.post<{ url: string }>("/upload", formData)
  return data.url
}

export function getAudioUrl(path: string | null | undefined): string {
  return getImageUrl(path)
}

export async function markConversationRead(conversationId: number): Promise<void> {
  await api.post(`/conversations/${conversationId}/read`)
}

export async function uploadAudio(file: File): Promise<string> {
  const formData = new FormData()
  formData.append("file", file)
  if (!useAuthStore.getState().token) throw new Error("Not authenticated")
  const { data } = await api.post<{ url: string }>("/upload/audio", formData)
  return data.url
}
