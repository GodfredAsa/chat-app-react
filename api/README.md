# Chat App — Backend API

FastAPI backend for the chat application: REST auth and resources, WebSocket real-time chat, SQLite persistence.

---

## Quick Start

```bash
cd api
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **Base URL:** http://localhost:8000  
- **Swagger UI:** http://localhost:8000/docs  
- **ReDoc:** http://localhost:8000/redoc  

---

## API Overview

All protected endpoints require:

```http
Authorization: Bearer <access_token>
```

### Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Register; returns token and user |
| POST | `/auth/login` | Log in; returns token and user |
| GET | `/auth/me` | Current user (protected) |

### Users

| Method | Path | Description |
|--------|------|-------------|
| GET | `/users` | List users (search, pagination); excludes current user |
| **POST** | **`/users/{user_id}/messages`** | **Send a message to the user with id `user_id`**; creates a direct conversation if one does not exist. Body: `{ "content": "..." }`. Returns the created message (201). |

### Conversations

| Method | Path | Description |
|--------|------|-------------|
| GET | `/conversations` | List conversations for current user |
| POST | `/conversations` | Create conversation (body: `{ "participant_ids": [2, 3] }`) |
| GET | `/conversations/{id}` | Get one conversation (must be participant) |

### Messages

| Method | Path | Description |
|--------|------|-------------|
| GET | `/conversations/{id}/messages` | Paginated message history |

### WebSocket

| Endpoint | Description |
|----------|-------------|
| `WS /ws/conversations/{conversation_id}?token=...` | Real-time send/receive messages in a conversation |

---

## Send message to a user (POST /users/{user_id}/messages)

- **Path:** `user_id` — recipient’s user id.
- **Body:** `{ "content": "message text" }` (required, 1–4096 characters).
- **Response:** 201 with the created message (id, conversation_id, sender_id, content, created_at, sender).
- **Errors:** 400 if sending to yourself or content empty; 404 if user not found; 401 if not authenticated.

The API finds or creates a **direct conversation** (exactly two participants: you and the recipient), then creates the message in that conversation.

---

## Documentation

- **API.md** — Full API reference (request/response shapes, errors, WebSocket protocol).
- **PLAN.md** — Architecture, tech stack, data model, run instructions.
