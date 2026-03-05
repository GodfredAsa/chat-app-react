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

## Running the Server (API)

From the project root:

1. **Go to the API directory and create a virtual environment (first time only):**
   ```bash
   cd api
   python3 -m venv .venv
   source .venv/bin/activate
   ```
   On Windows: `.venv\Scripts\activate`

2. **Install dependencies (first time only):**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run database migrations (first time, or after schema changes):**
   ```bash
   python -m alembic upgrade head
   ```

4. **Start the API server:**
   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

   - **`--reload`** — Auto-reload on code changes (development).
   - **`--host 0.0.0.0`** — Listen on all interfaces (optional, for access from other devices).
   - **`--port 8000`** — Port number (default is 8000).

   The API will be available at **http://localhost:8000**. Interactive docs: **http://localhost:8000/docs**.

---

## Running the Client

From the project root:

1. **Go to the client directory:**
   ```bash
   cd client
   ```

2. **Install dependencies (first time only):**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

   The app will be available at **http://localhost:5173**. Ensure the API is running (see above) so the client can connect.

---

## Quick Start (API + Client)

1. In one terminal: run the **API** (see [Running the Server (API)](#running-the-server-api)).
2. In another terminal: run the **Client** (see [Running the Client](#running-the-client)).
3. Open **http://localhost:5173**, register or log in, create or open a conversation, and chat in real time.

**Audio calls:** To receive a call, the other user must have the **same conversation open** (same chat screen). Calls are signaled over the conversation WebSocket, so both parties need to be in that chat for the call to connect.

---

## Documentation

- **api/PLAN.md** — Backend plan: technologies, structure, data model, API and WebSocket flow.
- **client/PLAN.md** — Frontend plan: technologies, project structure, shadcn usage.
- **client/FLOW.md** — User flow and data flow (REST + WebSocket) for the client.


---------------------------- RUNNING THE SERVER -------------------------------------
cd api
python3 -m venv .venv
source .venv/bin/activate   # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
<!-- (First time, or after schema changes) Run migrations -->
python -m alembic upgrade head 
<!-- 4. Start the server -->
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
<!-- One-liner (from project root, with venv already active) -->
cd api && uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
-------------------------------------------------------------------------------------