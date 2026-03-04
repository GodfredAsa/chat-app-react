# Image Upload Plan for Chat App

This document outlines how to add image upload and where images will be stored when sending to a user.

---

## 1. Where images will be kept (storage options)

| Option | Where images live | Pros | Cons |
|--------|-------------------|------|------|
| **A. Local filesystem** | Server disk, e.g. `uploads/` or `static/media/` | Simple, no extra services | Doesn’t scale across servers; lost if server is replaced |
| **B. Cloud object storage (recommended)** | S3, Cloudflare R2, GCS, etc. | Scalable, durable, CDN-friendly | Needs bucket + credentials |
| **C. Database (BLOB)** | PostgreSQL `bytea` or similar | No separate storage service | Bloats DB, slower, poor for large files |

**Recommendation:** Use **cloud object storage** (e.g. **S3** or **Cloudflare R2**) for production. For local/dev, you can start with **local filesystem** and keep the same “upload → get URL” flow so switching to S3/R2 later is straightforward.

**Suggested layout:**

- **Production:** e.g. `https://your-cdn.com/chat-media/{conversation_id}/{message_id}/{filename}`  
  (or use object keys like `conversations/{id}/messages/{id}/{uuid}.jpg` and serve via CDN.)
- **Local/dev:** e.g. `http://localhost:8000/media/...` served by the API from a folder like `./uploads/`.

---

## 2. End-to-end flow (upload → send → show)

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Client    │     │   Backend API    │     │  Image storage  │
│  (React)    │     │  (e.g. :8000)    │     │  (FS or S3/R2)  │
└──────┬──────┘     └────────┬─────────┘     └────────┬────────┘
       │                     │                        │
       │  1. POST /upload    │                        │
       │  (multipart file)   │                        │
       │────────────────────>│  2. Validate & save   │
       │                     │──────────────────────>│
       │                     │                        │
       │  3. Return URL      │<──────────────────────│
       │<────────────────────│                        │
       │                     │                        │
       │  4. Send message    │                        │
       │  (type + content +  │                        │
       │   image_url) via WS │                        │
       │────────────────────>│  5. Persist message   │
       │                     │   & broadcast to user  │
       │                     │                        │
       │  6. Other user      │                        │
       │  receives message   │                        │
       │<────────────────────│                        │
       │                     │                        │
       │  7. Render image    │  8. GET /media/...    │
       │  via <img src=url>  │  or CDN URL            │
       │                     │                        │
```

- **Upload:** Client sends the file to the API; API stores it (disk or S3/R2) and returns a **public or signed URL**.
- **Send:** Client sends a **message** (text + optional image URL) over WebSocket (and optionally REST for history).
- **Delivery:** Backend saves the message and broadcasts it to the other participant; they receive the same message payload including the image URL.
- **Display:** Both sides render the image using that URL (same-origin `/media/...` or CDN).

---

## 3. Data model and API/WebSocket changes

### 3.1 Message shape (current vs with images)

**Current** (`client/src/types/index.ts`):

```ts
interface Message {
  id: number
  conversation_id: number
  sender_id: number
  content: string
  created_at: string
  sender?: User
}
```

**With images:** add an optional image URL (and optionally type) so one message can have text, image, or both:

```ts
interface Message {
  id: number
  conversation_id: number
  sender_id: number
  content: string
  created_at: string
  sender?: User
  image_url?: string   // URL to the stored image (or null)
  // optional: type?: 'text' | 'image' | 'text_and_image'
}
```

- **Storage:** Only the **URL** is stored in the DB (and in WebSocket payloads). The actual file lives in the chosen storage (filesystem or S3/R2).

### 3.2 New/updated API endpoints (backend)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `POST` | `/upload` or `/conversations/:id/upload` | Accept `multipart/form-data` file; validate (type, size); save to storage; return `{ url: string }`. |
| `GET` | `/media/*` or CDN | Serve the file (if using local FS) or redirect to signed/public S3 URL. |

- **Validation:** Restrict to image MIME types (e.g. `image/jpeg`, `image/png`, `image/gif`, `image/webp`) and a max size (e.g. 5–10 MB).

### 3.3 WebSocket message payload

**Send (client → server):**

- Text only: `{ type: "message", content: "Hello" }` (unchanged).
- With image: `{ type: "message", content: "Check this", image_url: "https://..." }`.

**Receive (server → client):** Same `message` object as today, with optional `image_url` so the other user’s client can show the image.

---

## 4. Client-side changes

| Area | Change |
|------|--------|
| **Types** | Add `image_url?: string` to `Message` in `client/src/types/index.ts`. |
| **AttachmentSheet** | “Gallery” opens file picker (e.g. `input type="file" accept="image/*"`); on select, call upload API then pass returned URL into send. |
| **Upload hook/API** | New function to `POST` file to `/upload` (or `/conversations/:id/upload`), return `url`. |
| **useWebSocket** | Extend `send(content, imageUrl?)` (or a small payload object) so the client can send `content` + `image_url` when present. |
| **Chat.tsx** | `handleSend` (or new `handleSendImage`) receives URL from AttachmentSheet and calls `send(content, imageUrl)`. Optimistic message can include `image_url`. |
| **MessageBubble** | If `message.image_url` is set, render `<img src={message.image_url} />` (with safety/sanitization and loading/error states). |

---

## 5. File layout (backend – where images are kept)

**If using local filesystem (e.g. dev):**

```
backend/
  uploads/                    # or static/media/
    conversations/
      {conversation_id}/
        {message_id}_{uuid}.jpg
```

- URL returned to client: e.g. `http://localhost:8000/media/conversations/1/42_abc123.jpg`.
- API serves `GET /media/*` from this directory.

**If using S3/R2:**

- Key: e.g. `chat-app/conversations/{conversation_id}/{message_id}_{uuid}.{ext}`.
- URL: bucket public URL or pre-signed URL, or front your bucket with a CDN and use that base URL in `image_url`.

---

## 6. Security and limits

- **Auth:** Upload and message endpoints must require a valid JWT; only allow uploads for conversations the user is in.
- **Validation:** Check `Content-Type` and magic bytes; reject non-image types and files over size limit.
- **Filenames:** Use UUIDs (or message_id + UUID) in the path to avoid overwrites and path traversal.
- **CORS:** If images are on a different origin (e.g. CDN), ensure CORS and cookie policy are correct if you ever need credentials.

---

## 7. Implementation order

1. **Backend:** Add `POST /upload` (or conversation-scoped upload), validate and save to disk (or S3); add `image_url` to message table and WebSocket message payload.
2. **Backend:** Persist and broadcast messages that include `image_url`.
3. **Client:** Add `image_url` to `Message` type and upload helper.
4. **Client:** Wire “Gallery” in AttachmentSheet to file picker → upload → send message with `image_url`.
5. **Client:** Extend WebSocket `send` and Chat `handleSend` to support `image_url`.
6. **Client:** Render images in `MessageBubble` when `message.image_url` is present.

After that you can add loading/error UI, thumbnails, and (if needed) migration to S3/R2 without changing the “upload → URL → send message” flow.
