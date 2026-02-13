# Chat App — API Plan & Architecture

## Overview

The **api** directory contains the backend for the chat application. It exposes a REST API for auth and resources, and WebSocket endpoints for real-time messaging. Data is persisted in SQLite.

---

## Technologies & Usage

| Technology | Purpose |
|------------|--------|
| **FastAPI** | Async web framework for REST routes, WebSocket handlers, dependency injection, and automatic OpenAPI docs. |
| **SQLite** | File-based relational database for users, conversations, and messages. Chosen for simplicity and zero setup. |
| **SQLAlchemy** | ORM for models, sessions, and queries. Works with SQLite via `sqlite:///./chat.db`. |
| **Alembic** | Database migrations (schema changes) for SQLAlchemy models. |
| **Pydantic** | Request/response schemas, validation, and settings (e.g. `pydantic-settings` for env config). |
| **python-jose** / **passlib** | JWT creation/validation and password hashing for authentication. |
| **WebSockets** (FastAPI) | Real-time bidirectional messaging; one endpoint per conversation or a single endpoint with room/channel logic. |
| **Uvicorn** | ASGI server to run the FastAPI app in development and production. |
| **python-multipart** | Parsing form data and file uploads if needed later. |

---

## Directory Structure (Proposed)

```
api/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI app, CORS, router includes
│   ├── config.py            # Settings (DB URL, JWT secret, etc.)
│   ├── database.py          # SQLAlchemy engine, SessionLocal, Base
│   ├── models/              # SQLAlchemy models
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── conversation.py
│   │   └── message.py
│   ├── schemas/             # Pydantic schemas
│   │   ├── __init__.py
│   │   ├── user.py
│   │   ├── conversation.py
│   │   └── message.py
│   ├── routers/             # REST route modules
│   │   ├── __init__.py
│   │   ├── auth.py          # register, login, me
│   │   ├── users.py         # list users, profile
│   │   ├── conversations.py # list, create, get conversation
│   │   └── messages.py      # history (REST fallback)
│   ├── websocket/           # WebSocket handling
│   │   ├── __init__.py
│   │   └── chat.py          # connection manager, send/receive messages
│   ├── services/            # Business logic (optional)
│   │   ├── __init__.py
│   │   └── auth.py
│   └── dependencies.py      # get_db, get_current_user
├── alembic/                 # Migrations
├── alembic.ini
├── requirements.txt
└── PLAN.md                  # This file
```

---

## Data Model (SQLite)

- **users**: id, username, email, hashed_password, created_at, etc.
- **conversations**: id, created_at (and optionally type: direct/group, name).
- **conversation_participants**: user_id, conversation_id (many-to-many).
- **messages**: id, conversation_id, sender_id, content, created_at, read_at (optional).

Relations: User ↔ Conversation (via participants); Conversation → Messages; Message → User (sender).

---

## API Flow

1. **Auth**
   - `POST /auth/register` — create user, return token or 201.
   - `POST /auth/login` — validate credentials, return JWT.
   - `GET /auth/me` — return current user (protected).

2. **Users**
   - `GET /users` — list users (e.g. for “start conversation”), optionally search; protected.

3. **Conversations**
   - `GET /conversations` — list conversations for current user; protected.
   - `POST /conversations` — create conversation (e.g. with participant user ids); protected.
   - `GET /conversations/{id}` — get one conversation and metadata; protected.

4. **Messages**
   - `GET /conversations/{id}/messages` — paginated message history; protected.
   - Real-time: **WebSocket** `WS /ws/conversations/{id}` (or `/ws?conversation_id=`) for send/receive; validate JWT on connect, then broadcast to other participants in that conversation.

5. **WebSocket**
   - On connect: verify JWT, load user, ensure user is in conversation, add connection to a per-conversation room.
   - On message: validate, save to DB, broadcast to room (and optionally notify via REST if needed).
   - On disconnect: remove from room.

---

## Security & Config

- **JWT**: short-lived access token; optional refresh token later.
- **CORS**: allow origin of `client` (e.g. `http://localhost:5173` in dev).
- **SQLite**: path in config (e.g. `./chat.db`); ensure `api` process has write access to that path.

---

## Running the API

- Install: `pip install -r requirements.txt`
- Migrate: `alembic upgrade head`
- Run: `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`

---

## Documentation in This Directory

- **PLAN.md** (this file): technologies, structure, data model, API flow, and run instructions for the FastAPI backend.
- **API.md**: API reference — all REST endpoints, request/response shapes, WebSocket protocol, and data model.
