# Chat App API — Reference

Base URL (dev): `http://localhost:8000`

Interactive docs: **http://localhost:8000/docs** (Swagger UI)  
ReDoc: **http://localhost:8000/redoc**

---

## Authentication

Protected endpoints require the JWT in the header:

```http
Authorization: Bearer <access_token>
```

WebSocket connections pass the token in the query string: `?token=<access_token>`.

---

## Endpoints

### Auth

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Log in; returns token and user |
| GET | `/auth/me` | Current user (protected) |

**POST /auth/register**

Request body:

```json
{
  "username": "alice",
  "email": "alice@example.com",
  "password": "secret"
}
```

Response (200):

```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "username": "alice",
    "email": "alice@example.com",
    "created_at": "2025-02-13T12:00:00"
  }
}
```

Errors: `400` — username or email already registered.

---

**POST /auth/login**

Request body:

```json
{
  "username": "alice",
  "password": "secret"
}
```

Response (200): same shape as register (`access_token`, `token_type`, `user`).

Errors: `401` — incorrect username or password.

---

**GET /auth/me**

Headers: `Authorization: Bearer <token>`

Response (200):

```json
{
  "id": 1,
  "username": "alice",
  "email": "alice@example.com",
  "created_at": "2025-02-13T12:00:00"
}
```

Errors: `401` — missing or invalid token.

---

### Users

| Method | Path | Description |
|--------|------|-------------|
| GET | `/users` | List users (for “start conversation”); optional search |
| POST | `/users/{user_id}/messages` | Send a message to the user with id `user_id` (creates direct conversation if needed) |

**GET /users**

Headers: `Authorization: Bearer <token>`

Query:

- `search` (optional): filter by username or email (substring)
- `skip` (optional, default 0): pagination offset
- `limit` (optional, default 50, max 100): page size

Response (200): array of user objects (same shape as `user` in login/register). Current user is excluded.

---

**POST /users/{user_id}/messages**

Send a message from the current user to the user specified by `user_id`. If no direct conversation exists between the two users, one is created.

Headers: `Authorization: Bearer <token>`

Path:

- `user_id` (int): id of the recipient user.

Request body:

```json
{
  "content": "Hello!"
}
```

- `content` (string, required): message text; 1–4096 characters.

Response (201):

```json
{
  "id": 1,
  "conversation_id": 1,
  "sender_id": 1,
  "content": "Hello!",
  "created_at": "2025-02-13T12:00:00",
  "sender": {
    "id": 1,
    "username": "alice",
    "email": "alice@example.com",
    "created_at": "..."
  }
}
```

Errors: `400` — sending to yourself or empty content; `404` — recipient user not found; `401` — not authenticated.

---

### Conversations

| Method | Path | Description |
|--------|------|-------------|
| GET | `/conversations` | List conversations for current user |
| POST | `/conversations` | Create a conversation |
| GET | `/conversations/{id}` | Get one conversation (must be participant) |

**GET /conversations**

Headers: `Authorization: Bearer <token>`

Response (200):

```json
[
  {
    "id": 1,
    "created_at": "2025-02-13T12:00:00",
    "participants": [
      { "id": 1, "username": "alice", "email": "alice@example.com", "created_at": "..." },
      { "id": 2, "username": "bob", "email": "bob@example.com", "created_at": "..." }
    ]
  }
]
```

---

**POST /conversations**

Headers: `Authorization: Bearer <token>`

Request body:

```json
{
  "participant_ids": [2, 3]
}
```

Current user is added automatically. At least one other participant is required.

Response (201): same shape as one element in `GET /conversations`.

Errors: `400` — invalid or missing participant IDs.

---

**GET /conversations/{id}`**

Headers: `Authorization: Bearer <token>`

Response (200): single conversation with `id`, `created_at`, `participants`.

Errors: `403` — not a participant; `404` — conversation not found.

---

### Messages

| Method | Path | Description |
|--------|------|-------------|
| GET | `/conversations/{id}/messages` | Paginated message history |

**GET /conversations/{id}/messages**

Headers: `Authorization: Bearer <token>`

Query:

- `skip` (optional, default 0)
- `limit` (optional, default 50, max 100)

Response (200):

```json
[
  {
    "id": 1,
    "conversation_id": 1,
    "sender_id": 1,
    "content": "Hello!",
    "created_at": "2025-02-13T12:00:00",
    "sender": {
      "id": 1,
      "username": "alice",
      "email": "alice@example.com",
      "created_at": "..."
    }
  }
]
```

Order: chronological (oldest first).  
Errors: `403` — not a participant.

---

### WebSocket

**WS /ws/conversations/{conversation_id}**

Query: `token=<access_token>` (required).

- Connect: token is validated; user must be a participant. On success, connection is added to the conversation room.
- Close codes: `4001` — missing/invalid token; `4003` — not a participant.

**Sending a message (client → server)**

JSON text frame:

```json
{
  "type": "message",
  "content": "Your message here"
}
```

- Content is required, trimmed, max 4096 characters.
- Message is stored and broadcast to all connections in the room (including sender).

**Receiving a message (server → client)**

JSON frame:

```json
{
  "type": "message",
  "message": {
    "id": 1,
    "conversation_id": 1,
    "sender_id": 1,
    "content": "Your message here",
    "created_at": "2025-02-13T12:00:00",
    "sender": {
      "id": 1,
      "username": "alice",
      "email": "alice@example.com",
      "created_at": "..."
    }
  }
}
```

**Errors (server → client)**

```json
{ "type": "error", "detail": "Invalid JSON" }
{ "type": "error", "detail": "Expected { type: 'message', content: string }" }
{ "type": "error", "detail": "Content required" }
```

---

## Data model (SQLite)

- **users** — id, username, email, hashed_password, created_at
- **conversations** — id, created_at
- **conversation_participants** — id, user_id, conversation_id
- **messages** — id, conversation_id, sender_id, content, created_at

---

## Running the API

From the project root (or from `api/`):

```bash
cd api
python3 -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Optional: create a `.env` in `api/` with `SECRET_KEY`, `DATABASE_URL`, etc. See `app/config.py` for supported variables.
