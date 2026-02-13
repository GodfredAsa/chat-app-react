import { useEffect } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { useAuthStore } from "@/stores/auth"
import { api } from "@/lib/api"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { ChatLayout } from "@/components/layout/ChatLayout"
import { Login } from "@/pages/Login"
import { Register } from "@/pages/Register"
import { Account } from "@/pages/Account"
import { Conversations } from "@/pages/Conversations"
import { Chat } from "@/pages/Chat"

export default function App() {
  const { token, user, setAuth, logout } = useAuthStore()

  useEffect(() => {
    if (!token || user) return
    api
      .get("/auth/me")
      .then((res) => setAuth(token, res.data))
      .catch(() => logout())
  }, [token, user, setAuth, logout])

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/conversations"
          element={
            <ProtectedRoute>
              <ChatLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Conversations />} />
          <Route path=":id" element={<Chat />} />
        </Route>
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <Account />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/conversations" replace />} />
        <Route path="*" element={<Navigate to="/conversations" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
