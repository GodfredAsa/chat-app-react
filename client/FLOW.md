# Chat App — Client Flow & Data Flow

## Overview

This document describes the **user flow** (screens and navigation) and **data flow** (REST, WebSocket, and state) for the React client.

---

## User Flow

### 1. Unauthenticated

- **Entry**: User opens app (e.g. `/` or `/login`).
- **Login**: User enters credentials on Login page → `POST /auth/login` → store JWT and user → redirect to `/conversations`.
- **Register**: From login, link to Register → fill form → `POST /auth/register` → then login or auto-login → redirect to `/conversations`.
- **Protected routes**: If user is not logged in and visits `/conversations` or `/conversations/:id`, redirect to `/login`.

### 2. Authenticated — Conversation List

- **Screen**: List of conversations (sidebar or main view); each row shows other participant(s), last message preview, timestamp.
- **Actions**:
  - Click “New chat” / “Start conversation” → open user picker (from `GET /users`) → create conversation `POST /conversations` → navigate to `/conversations/{id}`.
  - Click a conversation → navigate to `/conversations/{id}` and load that chat.

### 3. Authenticated — Chat View

- **Screen**: Header (conversation/participant name), scrollable message list, input at bottom.
- **On enter**:
  - Fetch message history: `GET /conversations/{id}/messages` (paginated if needed).
  - Open WebSocket: `WS /ws/conversations/{id}` (or equivalent), with JWT (e.g. query param or subprotocol).
- **Sending**: User types and sends → client sends message over WebSocket (and/or `POST` for persistence if API design uses it); optimistically append to UI, then confirm or replace with server message.
- **Receiving**: On WebSocket message → append to message list (and invalidate/refetch if using React Query).
- **Leaving**: On navigate away or unmount → close WebSocket.

### 4. Logout

- **Action**: User clicks Logout → clear token and user from store → redirect to `/login`.

---

## Data Flow

### Auth

- **Login/Register**: REST only. Client sends credentials → API returns JWT (and user). Client stores token (e.g. in memory + optional localStorage) and user in Zustand (or Context). All subsequent REST calls send `Authorization: Bearer <token>`.
- **Session check**: On app load, optional `GET /auth/me` to restore user; if 401, clear state and show login.

### Conversations

- **List**: `GET /conversations` (with auth). Result stored in React Query; cache key e.g. `['conversations']`. Refetch on window focus or after creating a new conversation.
- **Create**: `POST /conversations` with body e.g. `{ participant_ids: [...] }`. On success, invalidate `['conversations']` and navigate to new conversation.

### Messages

- **History**: `GET /conversations/{id}/messages` (with auth). Stored in React Query key `['messages', conversationId]`. Used for initial load and optional “load more”.
- **Real-time**: WebSocket connection per conversation (or one connection with conversation_id in messages). Incoming messages: either push into React Query cache or append to local state and sync with server; outgoing: send via WS, then add to UI (optimistic) and let server echo or send confirmation.

### WebSocket Lifecycle

1. **Connect**: When entering `/conversations/:id`, open WebSocket with auth (e.g. `?token=...` or header if supported).
2. **Send**: On submit, send `{ type: 'message', content: '...' }` (or API-defined shape).
3. **Receive**: On message, parse payload, add to message list (and persist in cache/state).
4. **Disconnect**: On leave conversation or logout, close WebSocket and clean up.

---

## Route Summary

| Route | Access | Description |
|-------|--------|-------------|
| `/login` | Public | Login form |
| `/register` | Public | Registration form |
| `/conversations` | Protected | Conversation list; optional “new chat” and user picker |
| `/conversations/:id` | Protected | Chat view for one conversation; REST + WebSocket |

---

## State Summary

- **Auth store** (Zustand): `token`, `user`, `setUser`, `logout`.
- **React Query**: `conversations`, `messages(conversationId)`, `users` (for new chat).
- **Local component state**: current conversation id for WebSocket, input value, loading flags as needed.
- **WebSocket**: one ref or store field per active conversation to hold the socket instance and avoid duplicate connections.

This flow keeps auth and conversation list on REST, and real-time chat on WebSocket, with clear entry/exit points for each screen.
