# Chat App — Client Plan & Technologies

## Overview

The **client** directory contains the React frontend for the chat application. It uses **shadcn/ui** for UI components and styling, talks to the FastAPI backend via REST and WebSocket, and stores minimal client state (auth token, current user, active conversation).

---

## Technologies & Usage

| Technology | Purpose |
|------------|--------|
| **React** | UI library; components for login, conversation list, chat view, and message input. |
| **Vite** | Build tool and dev server; fast HMR and modern ESM. |
| **TypeScript** | Typed JS for components, API client, and WebSocket handlers. |
| **shadcn/ui** | Component library (copy-paste components built on Radix UI + Tailwind CSS). Used for: Button, Input, Card, Avatar, ScrollArea, Dialog, DropdownMenu, Toast, etc. Theming via CSS variables. |
| **Tailwind CSS** | Utility-first CSS; required by shadcn. Used for layout, spacing, and custom styles. |
| **React Router** | Client-side routing: `/login`, `/`, `/conversations`, `/conversations/:id`. |
| **TanStack Query (React Query)** | Server state: fetching conversations, message history, user list; caching and refetch. |
| **WebSocket (native or library)** | Real-time messages: connect to `ws://.../ws/conversations/{id}`, send/receive messages, update UI. |
| **Zustand** (or React Context) | Client state: auth token, current user, active conversation id, WebSocket instance. |
| **Axios** (or fetch) | HTTP client for login, register, and REST API calls; attach JWT in headers. |

---

## Directory Structure (Proposed)

```
client/
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css              # Tailwind + shadcn theme variables
│   ├── lib/
│   │   ├── api.ts             # Axios instance, base URL, auth header
│   │   ├── websocket.ts       # WS connect/send/close helpers
│   │   └── utils.ts           # cn() etc. (shadcn)
│   ├── stores/
│   │   └── auth.ts            # Zustand: token, user, setUser, logout
│   ├── hooks/
│   │   ├── useConversations.ts
│   │   ├── useMessages.ts
│   │   └── useWebSocket.ts
│   ├── components/
│   │   ├── ui/                # shadcn components
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   └── ChatLayout.tsx
│   │   ├── chat/
│   │   │   ├── ConversationList.tsx
│   │   │   ├── MessageList.tsx
│   │   │   ├── MessageInput.tsx
│   │   │   └── MessageBubble.tsx
│   │   └── auth/
│   │       ├── LoginForm.tsx
│   │       └── RegisterForm.tsx
│   ├── pages/
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Conversations.tsx  # List + layout
│   │   └── Chat.tsx           # Single conversation view
│   └── types/
│       └── index.ts           # User, Conversation, Message
├── public/
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── components.json            # shadcn config
├── PLAN.md                    # This file
└── FLOW.md                    # User and data flow
```

---

## shadcn/ui Usage

- **Initial setup**: `npx shadcn-ui@latest init` in `client`; choose Tailwind, CSS variables, default theme.
- **Add components** as needed: `npx shadcn-ui@latest add button input card avatar scroll-area dialog dropdown-menu sonner`.
- **Theming**: Edit `src/index.css` (or `app/globals.css`) for `--background`, `--foreground`, `--primary`, etc., to match the app’s look.
- **Layout**: Use `Card`, `ScrollArea`, and flex/grid with Tailwind; keep forms and lists accessible and responsive.

---

## Running the Client

- Install: `npm install`
- Run: `npm run dev` (Vite default: `http://localhost:5173`)
- Build: `npm run build`
- Preview: `npm run preview`

---

## Documentation in This Directory

- **PLAN.md** (this file): technologies, project structure, and shadcn usage.
- **FLOW.md**: user flows, screen-to-screen navigation, and data flow (REST + WebSocket).
