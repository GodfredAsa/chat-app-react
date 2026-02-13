# Chat App

A real-time chat application with a **FastAPI** backend and a **React** frontend using **shadcn/ui**. Data is stored in **SQLite**.

---

## Repository Layout

| Directory | Purpose |
|-----------|--------|
| **api/** | FastAPI backend: REST auth & resources, WebSocket chat, SQLite via SQLAlchemy. See **api/PLAN.md** for architecture and API flow. |
| **client/** | React frontend: Vite + TypeScript, shadcn/ui, WebSocket client. See **client/PLAN.md** and **client/FLOW.md** for tech stack and user/data flow. |

---

## Technologies at a Glance

### Backend (api)

- **FastAPI** — REST + WebSocket API
- **SQLite** — Database
- **SQLAlchemy** — ORM
- **Alembic** — Migrations
- **Pydantic** — Schemas & validation
- **JWT + Passlib** — Auth
- **Uvicorn** — ASGI server

### Frontend (client)

- **React** + **TypeScript** + **Vite**
- **shadcn/ui** — UI components (Radix + Tailwind)
- **React Router** — Routing
- **TanStack Query** — Server state
- **Zustand** — Auth/client state
- **WebSocket** — Real-time messages
- **Axios** — HTTP client

---

## Quick Start (After Implementation)

1. **API**
   ```bash
   cd api
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload --port 8000
   ```

2. **Client**
   ```bash
   cd client
   npm install
   npm run dev
   ```

3. Open `http://localhost:5173`, register or log in, create or open a conversation, and chat in real time.

---

## Documentation

- **api/PLAN.md** — Backend plan: technologies, structure, data model, API and WebSocket flow.
- **client/PLAN.md** — Frontend plan: technologies, project structure, shadcn usage.
- **client/FLOW.md** — User flow and data flow (REST + WebSocket) for the client.


-----------------------------------------------------------------
NAME IS SIMON BUT SAID DESMOND.
055 781 8433 ==> REGISTERED NAME IS ERNESTINA DEDE YAA DAMESHIE.
024 588 6796 ==> REGISTERED NAME IS SIMON DONKOH.
X and FB handle names are quophysymon.
-----------------------------------------------------------------